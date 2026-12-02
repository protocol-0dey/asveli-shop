'use strict';
/* Outgoing e-mail of the ASVELI admin, through a transactional e-mail service (now: Brevo; later Amazon SES the same way).
   - The service key is sealed (AES-256-GCM, DATA_ENCRYPTION_KEY) and write-only: only the owner sets it, nobody can read it back.
   - Suppression list: an address that hard-bounced, complained (spam) or unsubscribed never gets mail again — the service reports these
     to a webhook with its own secret token.
   - Marketing mail goes only to people who subscribed themselves (subscribers table) and always carries an unsubscribe link plus the
     one-click List-Unsubscribe headers (RFC 8058). Transactional mail (orders, replies) has no such link but respects hard bounces.
   - A daily cap keeps the free plan (Brevo: 300/day) from being exceeded.
   - The log keeps no full addresses: a hash and the domain, enough to count and debug, not to rebuild a mailing list. */
const crypto = require('crypto');
const express = require('express');
const { db, getSetting, setSetting, audit } = require('../db');
const sec = require('../security');
const cfg = require('../config');
const { E } = require('../engine/errors');

db.exec(`CREATE TABLE IF NOT EXISTS mail_suppressions(email TEXT PRIMARY KEY, reason TEXT NOT NULL, source TEXT, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mail_log(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT, to_hash TEXT, to_domain TEXT, subject TEXT, status TEXT, provider_id TEXT, error TEXT);
CREATE INDEX IF NOT EXISTS mail_log_at ON mail_log(at);
CREATE TABLE IF NOT EXISTS mail_identities(key TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, kinds TEXT NOT NULL, purpose TEXT NOT NULL,
  rules TEXT, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0, updated_at INTEGER);`);

/* Mailboxes of the shop: each address has one job. 'purpose' and 'rules' are short notes for people and AI agents (Argon reads them
   through MCP before writing), so nobody has to remember which address is for what. kinds: which mail may go out from it. */
const IDENTITY_SEED = [
  ['orders', 'orders', 'ASVELI', 'transactional', 'Автоматические письма системы: подтверждения подписки, уведомления, позже — заказы и оплаты.', 'Только автоматические письма сервера. Вручную не писать. Без рекламы.', 1],
  ['info', 'info', 'ASVELI', 'transactional', 'Первое письмо новому поставщику и общие вопросы о сотрудничестве.', 'Одно письмо — один получатель, лично и по делу, на опубликованный контактный адрес фирмы. Никаких массовых рассылок и списков. Предложить подписку на news@ можно только ссылкой, не подписывать самим.', 2],
  ['partners', 'partners', 'ASVELI Partners', 'transactional', 'Переписка с партнёрами, с которыми уже работаем, и с партнёрскими сетями (webePartners, TradeTracker, Awin…).', 'Только с действующими партнёрами и сетями. Регистрационные данные и договоры — решает владелец.', 3],
  ['support', 'support', 'ASVELI Support', 'transactional', 'Ответы покупателям: вопросы, проблемы, жалобы. Сюда же приходят ответы на письма с orders@.', 'Вежливо, конкретно, без обещаний, которых не можем выполнить (товар продаёт и отправляет поставщик). Персональные данные не пересылать.', 4],
  ['news', 'news', 'ASVELI News', 'marketing', 'Рассылка новостей: новые поставщики, подборки товаров.', 'Только тем, кто сам подписался и подтвердил подписку. В каждом письме ссылка «отписаться» (сервер добавляет сам). Купленные и собранные базы — запрещено.', 5]
];
const MAIL_DOMAIN = process.env.MAIL_DOMAIN || 'asveli.com';
if (!db.prepare('SELECT COUNT(*) c FROM mail_identities').get().c) {
  const ins = db.prepare('INSERT INTO mail_identities(key,email,name,kinds,purpose,rules,sort,updated_at) VALUES(?,?,?,?,?,?,?,?)');
  for (const [k, local, name, kinds, purpose, rules, sort] of IDENTITY_SEED) ins.run(k, `${local}@${MAIL_DOMAIN}`, name, kinds, purpose, rules, sort, Date.now());
}
const identities = () => db.prepare('SELECT key, email, name, kinds, purpose, rules, active, updated_at FROM mail_identities ORDER BY sort, key').all()
  .map(r => ({ ...r, kinds: r.kinds.split(','), active: !!r.active }));
function saveIdentity(key, b, create) {
  if (!/^[a-z][a-z0-9_-]{1,30}$/.test(String(key))) throw E.bad('invalid_key');
  const cur = db.prepare('SELECT * FROM mail_identities WHERE key=?').get(key);
  if (create ? cur : !cur) throw create ? E.bad('identity_exists') : E.notFound();
  const v = { ...(cur || { active: 1, sort: 50, kinds: 'transactional' }) };
  if (b.email !== undefined) { const e = norm(b.email); if (!EMAIL.test(e)) throw E.bad('invalid_email'); v.email = e; }
  if (b.name !== undefined) { const n = String(b.name).replace(/[\r\n<>"]/g, '').trim().slice(0, 60); if (!n) throw E.bad('invalid_name'); v.name = n; }
  if (b.purpose !== undefined) { const t = String(b.purpose).trim().slice(0, 500); if (!t) throw E.bad('purpose_required'); v.purpose = t; }
  if (b.rules !== undefined) v.rules = String(b.rules).trim().slice(0, 1000) || null;
  if (b.kinds !== undefined) { const k = (Array.isArray(b.kinds) ? b.kinds : String(b.kinds).split(',')).map(x => String(x).trim()).filter(Boolean); if (!k.length || k.some(x => !['transactional', 'marketing'].includes(x))) throw E.bad('invalid_kinds'); v.kinds = [...new Set(k)].join(','); }
  if (b.active !== undefined) v.active = b.active ? 1 : 0;
  if (!v.email || !v.name || !v.purpose) throw E.bad('email_name_purpose_required');
  db.prepare('INSERT INTO mail_identities(key,email,name,kinds,purpose,rules,active,sort,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET email=excluded.email, name=excluded.name, kinds=excluded.kinds, purpose=excluded.purpose, rules=excluded.rules, active=excluded.active, updated_at=excluded.updated_at')
    .run(key, v.email, v.name, v.kinds, v.purpose, v.rules, v.active, v.sort, Date.now());
  return identities().find(x => x.key === key);
}

const KEY = 'mail.settings', AAD = 'mail:key', HOOK_AAD = 'mail:hook';
const PROVIDERS = { brevo: { url: 'https://api.brevo.com/v3/smtp/email', freeDaily: 300 } };
const EMAIL = /^[^\s@<>"',;]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const norm = e => String(e || '').trim().toLowerCase();
const hash = e => crypto.createHash('sha256').update('mail:' + norm(e)).digest('hex').slice(0, 24);

const stored = () => { try { return JSON.parse(getSetting(KEY) || '{}'); } catch { return {}; } };
function view() {
  const s = stored();
  const sent = db.prepare("SELECT COUNT(*) c FROM mail_log WHERE at>=? AND status='sent'").get(Date.now() - 864e5).c;
  return { provider: s.provider || 'none', providers: Object.keys(PROVIDERS), from_email: s.from_email || '', from_name: s.from_name || 'ASVELI', reply_to: s.reply_to || '',
    daily_limit: s.daily_limit || 280, sent_24h: sent, key_set: !!s.key, key_hint: s.key_hint || null,
    webhook_url: s.hook ? `${cfg.baseUrl}/api/mail/webhook/${s.provider || 'brevo'}?token=${hookToken(s)}` : null,
    suppressed: db.prepare('SELECT COUNT(*) c FROM mail_suppressions').get().c };
}
function hookToken(s) { try { return sec.open(s.hook, HOOK_AAD); } catch { return null; } }

function save(patch) {
  const s = stored(), next = { ...s };
  if (patch.provider !== undefined) { if (patch.provider !== 'none' && !PROVIDERS[patch.provider]) throw E.bad('invalid_provider'); next.provider = patch.provider; }
  for (const k of ['from_email', 'reply_to']) if (patch[k] !== undefined) { const v = norm(patch[k]); if (v && !EMAIL.test(v)) throw E.bad('invalid_' + k); next[k] = v; }
  if (patch.from_name !== undefined) { const v = String(patch.from_name).replace(/[\r\n<>"]/g, '').trim().slice(0, 60); next.from_name = v || 'ASVELI'; }
  if (patch.daily_limit !== undefined) { const n = Number(patch.daily_limit); if (!Number.isInteger(n) || n < 1 || n > 1e6) throw E.bad('invalid_daily_limit'); next.daily_limit = n; }
  if (patch.apiKey !== undefined && patch.apiKey !== '') {
    if (typeof patch.apiKey !== 'string' || patch.apiKey.length < 16 || patch.apiKey.length > 400 || /[\s\u0000-\u001f]/.test(patch.apiKey)) throw E.bad('invalid_api_key');
    next.key = sec.seal(patch.apiKey, AAD); next.key_hint = '…' + patch.apiKey.slice(-4);
  }
  if (!next.hook) next.hook = sec.seal(crypto.randomBytes(24).toString('base64url'), HOOK_AAD);
  setSetting(KEY, JSON.stringify(next));
  return view();
}
function rotateHook() { const s = stored(); s.hook = sec.seal(crypto.randomBytes(24).toString('base64url'), HOOK_AAD); setSetting(KEY, JSON.stringify(s)); return view(); }
function clearKey() { const s = stored(); delete s.key; delete s.key_hint; setSetting(KEY, JSON.stringify(s)); return view(); }

/* ---------- suppression and consent ---------- */
const suppressed = email => !!db.prepare('SELECT 1 FROM mail_suppressions WHERE email=?').get(norm(email));
function suppress(email, reason, source) {
  const e = norm(email); if (!EMAIL.test(e)) return false;
  db.prepare('INSERT INTO mail_suppressions(email,reason,source,at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET reason=excluded.reason, source=excluded.source, at=excluded.at').run(e, reason, source || null, Date.now());
  if (reason === 'unsubscribed' || reason === 'complaint') db.prepare('DELETE FROM subscribers WHERE lower(email)=?').run(e);
  return true;
}
const unsubToken = email => crypto.createHmac('sha256', cfg.keys.mail).update('unsub:' + norm(email)).digest('base64url').slice(0, 32);
const unsubUrl = email => `${cfg.baseUrl}/api/mail/unsubscribe?e=${encodeURIComponent(norm(email))}&t=${unsubToken(email)}`;

/* ---------- layout ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FOOT = {
  pl: { unsub: 'Wypisz się z newslettera', why: 'Otrzymujesz tę wiadomość, ponieważ zapisałeś(-aś) się na newsletter ASVELI.' },
  en: { unsub: 'Unsubscribe', why: 'You receive this e-mail because you subscribed to the ASVELI newsletter.' },
  de: { unsub: 'Newsletter abbestellen', why: 'Sie erhalten diese E-Mail, weil Sie den ASVELI-Newsletter abonniert haben.' },
  ru: { unsub: 'Отписаться от рассылки', why: 'Вы получили это письмо, потому что подписались на рассылку ASVELI.' }
};
function layout({ title, paragraphs, lang = 'pl', unsubscribe }) {
  const f = FOOT[lang] || FOOT.en;
  const body = paragraphs.map(p => `<p style="margin:0 0 14px;line-height:1.5">${esc(p)}</p>`).join('');
  const foot = unsubscribe ? `<p style="font-size:12px;color:#777;margin-top:24px">${esc(f.why)} <a href="${esc(unsubscribe)}">${esc(f.unsub)}</a></p>` : '';
  const html = `<!doctype html><html lang="${esc(lang)}"><body style="margin:0;background:#f5f5f2;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:8px;padding:28px">
<div style="font-weight:700;font-size:20px;letter-spacing:.08em;margin-bottom:18px">ASVELI</div><h1 style="font-size:20px;margin:0 0 16px">${esc(title)}</h1>${body}${foot}</div></div></body></html>`;
  const text = [title, '', ...paragraphs, ...(unsubscribe ? ['', `${f.unsub}: ${unsubscribe}`] : [])].join('\n');
  return { html, text };
}

/* ---------- send ---------- */
function log(kind, to, subject, status, providerId, error) {
  db.prepare('INSERT INTO mail_log(at,kind,to_hash,to_domain,subject,status,provider_id,error) VALUES(?,?,?,?,?,?,?,?)')
    .run(Date.now(), kind, hash(to), norm(to).split('@')[1] || null, String(subject).slice(0, 150), status, providerId || null, error ? String(error).slice(0, 200) : null);
}
// kind: 'transactional' | 'marketing'
async function send({ to, subject, title, paragraphs, lang = 'pl', kind = 'transactional', from }) {
  const s = stored(), email = norm(to);
  let idn = null;
  if (from !== undefined && from !== null) {
    idn = db.prepare('SELECT * FROM mail_identities WHERE key=? AND active=1').get(String(from));
    if (!idn) throw E.bad('unknown_sender');
    if (!idn.kinds.split(',').includes(kind)) throw E.bad('sender_not_for_' + kind);
  } else if (kind === 'marketing') {
    idn = db.prepare("SELECT * FROM mail_identities WHERE key='news' AND active=1").get() || null;
  }
  if (!EMAIL.test(email)) throw E.bad('invalid_recipient');
  if (typeof subject !== 'string' || !subject.trim() || subject.length > 150 || /[\r\n]/.test(subject)) throw E.bad('invalid_subject');
  if (!Array.isArray(paragraphs) || !paragraphs.length || paragraphs.some(p => typeof p !== 'string' || p.length > 5000)) throw E.bad('invalid_body');
  const prov = PROVIDERS[s.provider]; if (!prov || !s.key) throw E.bad('mail_not_configured');
  if (!s.from_email) throw E.bad('mail_no_sender');
  const sup = db.prepare('SELECT reason FROM mail_suppressions WHERE email=?').get(email);
  if (sup && (kind === 'marketing' || sup.reason !== 'unsubscribed')) { log(kind, email, subject, 'suppressed', null, sup.reason); return { status: 'suppressed', reason: sup.reason }; }
  if (kind === 'marketing' && !db.prepare('SELECT 1 FROM subscribers WHERE lower(email)=?').get(email)) { log(kind, email, subject, 'no_consent'); return { status: 'no_consent' }; }
  const sent = db.prepare("SELECT COUNT(*) c FROM mail_log WHERE at>=? AND status='sent'").get(Date.now() - 864e5).c;
  if (sent >= (s.daily_limit || 280)) { log(kind, email, subject, 'daily_limit'); throw E.bad('mail_daily_limit'); }
  const unsub = kind === 'marketing' ? unsubUrl(email) : null;
  const { html, text } = layout({ title: title || subject, paragraphs, lang, unsubscribe: unsub });
  const body = { sender: idn ? { name: idn.name, email: idn.email } : { name: s.from_name || 'ASVELI', email: s.from_email }, to: [{ email }], subject, htmlContent: html, textContent: text, tags: [kind, ...(idn ? [idn.key] : [])] };
  if (s.reply_to) body.replyTo = { email: s.reply_to };
  if (unsub) body.headers = { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
  const url = (cfg.ai.allowPrivateHosts && process.env.MAIL_BREVO_URL) || prov.url;           // a fake service only in tests
  let r, j = {};
  try {
    r = await fetch(url, { method: 'POST', headers: { 'api-key': sec.open(s.key, AAD), 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    try { j = await r.json(); } catch { /* empty */ }
  } catch (e) { log(kind, email, subject, 'failed', null, 'network'); throw E.bad('mail_service_unreachable'); }
  if (!r.ok) { log(kind, email, subject, 'failed', null, `${r.status} ${j.code || ''}`); throw E.bad('mail_service_' + r.status); }
  log(kind, email, subject, 'sent', j.messageId || null);
  return { status: 'sent', id: j.messageId || null };
}

/* ---------- public endpoints: unsubscribe page/one-click and the service's event webhook ---------- */
const PAGE = (msg) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASVELI</title></head>
<body style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 16px;color:#1a1a1a"><h1 style="font-size:20px">ASVELI</h1><p>${msg}</p></body></html>`;
function publicRouter() {
  const r = express.Router();
  const checkUnsub = (req, res) => {
    const e = norm(req.query.e), t = String(req.query.t || '');
    const good = EMAIL.test(e) && t.length === 32 && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(unsubToken(e)));
    if (!good) { res.status(400).type('html').send(PAGE('Link jest nieprawidłowy. / The link is not valid.')); return null; }
    return e;
  };
  // the page itself asks to confirm (mail scanners open links; only a POST unsubscribes)
  r.get('/api/mail/unsubscribe', (req, res) => {
    const e = checkUnsub(req, res); if (!e) return;
    res.type('html').send(PAGE(`<form method="post"><p>Wypisać adres ${esc(e)} z newslettera ASVELI? / Unsubscribe ${esc(e)}?</p><button type="submit" style="padding:10px 18px">Wypisz / Unsubscribe</button></form>`));
  });
  r.post('/api/mail/unsubscribe', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
    const e = checkUnsub(req, res); if (!e) return;
    suppress(e, 'unsubscribed', 'link'); audit(null, 'mail.unsubscribe', hash(e), 'public');
    res.type('html').send(PAGE('Wypisano. Nie będziesz już otrzymywać newslettera. / You are unsubscribed.'));
  });
  // Brevo transactional webhook: hard_bounce, spam, blocked, unsubscribed, invalid_email → suppression list
  r.post('/api/mail/webhook/brevo', express.json({ limit: '64kb' }), (req, res) => {
    const want = hookToken(stored()), got = String(req.query.token || '');
    if (!want || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) return res.status(401).json({ error: 'bad_token' });
    const events = Array.isArray(req.body) ? req.body : [req.body];
    const MAP = { hard_bounce: 'hard_bounce', spam: 'complaint', complaint: 'complaint', blocked: 'blocked', unsubscribed: 'unsubscribed', invalid_email: 'invalid' };
    let n = 0;
    for (const ev of events.slice(0, 500)) { const why = ev && MAP[ev.event]; if (why && suppress(ev.email, why, 'brevo')) n++; }
    if (n) audit(null, 'mail.suppressed', `${n} via brevo webhook`, 'webhook');
    res.json({ ok: true, suppressed: n });
  });
  return r;
}

module.exports = { view, save, clearKey, rotateHook, send, identities, saveIdentity, suppress, suppressed, publicRouter, layout, unsubUrl, hash };
