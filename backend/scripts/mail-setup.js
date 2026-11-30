#!/usr/bin/env node
'use strict';
/* One-shot e-mail setup for asveli.com, without a browser:
     Cloudflare: Email Routing (kontakt@, zamowienia@, sprzedawcy@, dmarc@ → Gmail) and the DNS records Brevo asks for;
     Brevo: the sending domain (create, authenticate), the sender zamowienia@asveli.com, the bounce/complaint webhook;
     the admin: provider, sender and the Brevo key go into «Почта» (sealed, as if the owner had saved them there).

   Run on the server, from the backend folder:
     node --env-file=.env scripts/mail-setup.js            # shows the plan, changes nothing
     node --env-file=.env scripts/mail-setup.js --apply    # does it
   The keys come from ~/.asveli-mail.env (chmod 600), written by the owner — never from chat or git:
     BREVO_API_KEY=xkeysib-...
     CF_API_TOKEN=...   (Cloudflare API token, zone asveli.com: DNS Edit, Zone Settings Edit, Email Routing Rules Edit;
                         account: Email Routing Addresses Edit)
   Safe to run again: existing records are kept, nothing is ever deleted. Secrets are never printed. */
const fs = require('fs'), os = require('os'), path = require('path');

const APPLY = process.argv.includes('--apply');
const DOMAIN = process.env.MAIL_DOMAIN || 'asveli.com';
const FORWARD_TO = process.env.MAIL_FORWARD_TO || 'markialxend2@gmail.com';
const SENDER = { name: 'ASVELI', email: `zamowienia@${DOMAIN}` }, REPLY_TO = `kontakt@${DOMAIN}`;
const ALIASES = ['kontakt', 'zamowienia', 'sprzedawcy', 'dmarc'];

function loadKeys() {
  const f = process.env.MAIL_KEYS_FILE || path.join(os.homedir(), '.asveli-mail.env');
  if (!fs.existsSync(f)) die(`нет файла ${f}: создайте его (nano ${f}) с BREVO_API_KEY=... и CF_API_TOKEN=..., затем chmod 600 ${f}`);
  const st = fs.statSync(f); if (st.mode & 0o077) die(`файл ${f} доступен другим пользователям: выполните chmod 600 ${f}`);
  const out = {}; for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*"?([^"\s]+)"?\s*$/.exec(line); if (m) out[m[1]] = m[2]; }
  if (!out.BREVO_API_KEY) die('в файле нет BREVO_API_KEY');
  if (!out.CF_API_TOKEN) die('в файле нет CF_API_TOKEN');
  return out;
}
function die(msg) { console.error('✗ ' + msg); process.exit(1); }
const ok = m => console.log('✓ ' + m), todo = m => console.log((APPLY ? '→ ' : '• план: ') + m), warn = m => console.log('! ' + m);

/* ---------- APIs (keys only in headers; error bodies are shortened and never contain the key) ---------- */
let K;
async function brevo(method, p, body) {
  const r = await fetch((process.env.MAIL_TEST_BREVO || 'https://api.brevo.com/v3') + p, { method, headers: { 'api-key': K.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
  let j = null; try { j = await r.json(); } catch { /* empty */ }
  return { s: r.status, j };
}
async function cf(method, p, body) {
  const r = await fetch((process.env.MAIL_TEST_CF || 'https://api.cloudflare.com/client/v4') + p, { method, headers: { Authorization: 'Bearer ' + K.CF_API_TOKEN, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
  let j = {}; try { j = await r.json(); } catch { /* empty */ }
  return { s: r.status, ok: r.ok && j.success !== false, j, err: (j.errors || []).map(e => `${e.code} ${e.message}`).join('; ').slice(0, 200) };
}

/* ---------- DNS helpers ---------- */
const fqdn = h => { h = String(h || '').trim().replace(/\.$/, ''); if (!h || h === '@' || h === DOMAIN) return DOMAIN; return h.endsWith('.' + DOMAIN) ? h : `${h}.${DOMAIN}`; };
const unq = v => String(v || '').trim().replace(/^"|"$/g, '');
async function ensureRecord(zone, { type, name, content }) {
  type = type.toUpperCase(); name = fqdn(name); content = unq(content);
  const list = await cf('GET', `/zones/${zone}/dns_records?type=${type}&name=${encodeURIComponent(name)}&per_page=50`);
  if (!list.ok) die(`Cloudflare: не читаются DNS-записи (${list.err || list.s}) — у токена нет права DNS Edit?`);
  const recs = list.j.result || [];
  if (recs.some(r => unq(r.content).toLowerCase() === content.toLowerCase())) return ok(`DNS ${type} ${name} уже есть`);
  // SPF at the apex: one record only — merge the includes instead of adding a second v=spf1
  if (type === 'TXT' && /^v=spf1/i.test(content)) {
    const spf = recs.find(r => /^v=spf1/i.test(unq(r.content)));
    if (spf) {
      const have = unq(spf.content), add = content.split(/\s+/).filter(t => /^include:/i.test(t) && !have.includes(t));
      if (!add.length) return ok(`SPF уже содержит нужное (${name})`);
      const merged = have.replace(/\s+([~\-?+]all)\s*$/i, ` ${add.join(' ')} $1`);
      todo(`SPF ${name}: добавить ${add.join(' ')}`);
      if (APPLY) { const u = await cf('PATCH', `/zones/${zone}/dns_records/${spf.id}`, { content: merged }); u.ok ? ok('SPF обновлён') : die('SPF: ' + u.err); }
      return;
    }
  }
  if (type === 'TXT' && name.startsWith('_dmarc.') && recs.some(r => /^v=DMARC1/i.test(unq(r.content)))) return ok(`DMARC уже есть (${name}), второй не добавляю`);
  if (type === 'CNAME' && recs.length) return warn(`CNAME ${name} уже указывает на другое значение — не трогаю, проверьте вручную`);
  todo(`DNS ${type} ${name} = ${content.length > 60 ? content.slice(0, 57) + '…' : content}`);
  if (!APPLY) return;
  const c = await cf('POST', `/zones/${zone}/dns_records`, { type, name, content, ttl: 1, proxied: false });
  c.ok ? ok(`добавлено: ${type} ${name}`) : die(`Cloudflare: не добавилась запись ${type} ${name}: ${c.err}`);
}

async function main() {
  K = loadKeys();
  console.log(APPLY ? '== Настройка почты: ВЫПОЛНЯЮ' : '== Настройка почты: только план (запустите с --apply, чтобы выполнить)');

  /* Cloudflare zone */
  const z = await cf('GET', `/zones?name=${DOMAIN}`);
  if (!z.ok || !z.j.result || !z.j.result.length) die(`Cloudflare: зона ${DOMAIN} не найдена (${z.err || z.s}). Токен выдан на эту зону?`);
  const zone = z.j.result[0].id, account = z.j.result[0].account && z.j.result[0].account.id;
  ok(`Cloudflare: зона ${DOMAIN}`);

  /* Email Routing: enable, destination, rules */
  const er = await cf('GET', `/zones/${zone}/email/routing`);
  if (er.ok && er.j.result && er.j.result.enabled) ok('Email Routing уже включён');
  else {
    todo('включить Cloudflare Email Routing (MX и SPF для входящей почты)');
    if (APPLY) { const e = await cf('POST', `/zones/${zone}/email/routing/enable`, {}); e.ok ? ok('Email Routing включён') : warn(`Email Routing не включился (${e.err || e.s}). Включите в приложении Cloudflare: asveli.com → Email → Email Routing → Enable, потом запустите скрипт ещё раз.`); }
  }
  if (account) {
    const dests = await cf('GET', `/accounts/${account}/email/routing/addresses?per_page=50`);
    const d = dests.ok && (dests.j.result || []).find(x => x.email.toLowerCase() === FORWARD_TO);
    if (d && d.verified) ok(`адрес пересылки ${FORWARD_TO} подтверждён`);
    else if (d) warn(`адрес ${FORWARD_TO} ещё не подтверждён: откройте письмо от Cloudflare в Gmail и нажмите Verify`);
    else { todo(`адрес пересылки ${FORWARD_TO} (придёт письмо от Cloudflare — нажмите Verify)`); if (APPLY) { const a = await cf('POST', `/accounts/${account}/email/routing/addresses`, { email: FORWARD_TO }); a.ok ? ok('письмо подтверждения отправлено') : warn('адрес пересылки не добавился: ' + (a.err || a.s)); } }
  }
  const rules = await cf('GET', `/zones/${zone}/email/routing/rules?per_page=50`);
  const have = new Set(((rules.ok && rules.j.result) || []).flatMap(r => (r.matchers || []).map(m => String(m.value || '').toLowerCase())));
  for (const a of ALIASES) {
    const addr = `${a}@${DOMAIN}`;
    if (have.has(addr)) { ok(`пересылка ${addr} уже есть`); continue; }
    todo(`пересылка ${addr} → ${FORWARD_TO}`);
    if (APPLY) { const r = await cf('POST', `/zones/${zone}/email/routing/rules`, { name: `ASVELI ${a}`, enabled: true, matchers: [{ type: 'literal', field: 'to', value: addr }], actions: [{ type: 'forward', value: [FORWARD_TO] }] }); r.ok ? ok(`пересылка ${addr}`) : warn(`пересылка ${addr} не создана: ${r.err || r.s}`); }
  }

  /* Brevo domain */
  let dom = await brevo('GET', `/senders/domains/${DOMAIN}`);
  if (dom.s === 401) die('Brevo: ключ не принят (401). Проверьте BREVO_API_KEY.');
  if (dom.s === 404) {
    todo(`Brevo: добавить домен ${DOMAIN}`);
    if (!APPLY) { console.log('  (DNS-записи Brevo покажу после добавления домена — запустите с --apply)'); }
    else { const c = await brevo('POST', '/senders/domains', { name: DOMAIN }); if (c.s >= 300) die(`Brevo: домен не добавлен (${c.s} ${c.j && c.j.code || ''})`); ok('домен добавлен в Brevo'); dom = await brevo('GET', `/senders/domains/${DOMAIN}`); }
  }
  if (dom.s < 300 && dom.j) {
    const recs = Object.values(dom.j.dns_records || {}).filter(r => r && r.type && r.value != null);
    for (const r of recs) await ensureRecord(zone, { type: r.type, name: r.host_name, content: r.value });
    // DMARC even when Brevo does not list it (Gmail/Yahoo require one for bulk senders); start with p=none, reports to dmarc@
    if (!recs.some(r => /^_dmarc/i.test(r.host_name || ''))) await ensureRecord(zone, { type: 'TXT', name: '_dmarc', content: `v=DMARC1; p=none; rua=mailto:dmarc@${DOMAIN}` });
    if (dom.j.authenticated) ok('домен в Brevo подтверждён');
    else if (APPLY) {
      const a = await brevo('PUT', `/senders/domains/${DOMAIN}/authenticate`);
      a.s < 300 ? ok('Brevo: запрошена проверка домена (DNS может обновляться до 1 часа — если не прошло, запустите скрипт ещё раз позже)') : warn(`Brevo: домен пока не подтверждён (${a.s}). Через 10–60 минут запустите скрипт ещё раз.`);
    } else todo('Brevo: проверить домен (authenticate)');
  }

  /* Brevo sender */
  const senders = await brevo('GET', '/senders');
  const s = senders.s < 300 && (senders.j.senders || []).find(x => x.email.toLowerCase() === SENDER.email);
  if (s) ok(`отправитель ${SENDER.email} есть${s.active ? '' : ' (ещё не активен: подтвердите код из письма, оно придёт в Gmail через пересылку)'}`);
  else { todo(`Brevo: отправитель ${SENDER.name} <${SENDER.email}>`); if (APPLY) { const c = await brevo('POST', '/senders', SENDER); c.s < 300 ? ok('отправитель создан') : warn(`отправитель не создан (${c.s} ${c.j && (c.j.code || c.j.message) || ''})`); } }

  /* admin «Почта» + Brevo webhook (the webhook token never leaves the server) */
  if (!APPLY) { todo('админка «Почта»: Brevo, отправитель, ответы на ' + REPLY_TO + ', ключ Brevo (зашифрован)'); todo('Brevo: webhook отказов/жалоб → адрес админки'); return done(); }
  const mailer = require('../src/services/mailer');
  const v = mailer.save({ provider: 'brevo', from_email: SENDER.email, from_name: SENDER.name, reply_to: REPLY_TO, apiKey: K.BREVO_API_KEY });
  require('../src/db').audit(null, 'mail.settings', 'set by scripts/mail-setup.js (apiKey=(changed))', 'owner-script');
  ok('админка «Почта» настроена (ключ сохранён зашифрованным)');
  const hooks = await brevo('GET', '/webhooks?type=transactional');
  const base = v.webhook_url.split('?')[0];
  const existing = hooks.s < 300 && (hooks.j.webhooks || []).find(w => String(w.url || '').startsWith(base));
  if (existing) ok('webhook в Brevo уже есть');
  else {
    const w = await brevo('POST', '/webhooks', { url: v.webhook_url, description: 'ASVELI admin: suppression list', events: ['hardBounce', 'spam', 'blocked', 'invalid', 'unsubscribed'], type: 'transactional' });
    w.s < 300 ? ok('webhook отказов/жалоб создан') : warn(`webhook не создан (${w.s}). Он заработает, когда ${base.split('/api')[0]} будет открыт из интернета (DNS + nginx) — запустите скрипт ещё раз.`);
  }
  done();
}
function done() { console.log(APPLY ? '== Готово. Отправьте тест: админка → Почта → «Отправить тест».' : '== Это был план. Для выполнения: node --env-file=.env scripts/mail-setup.js --apply'); }

main().catch(e => die(e.message ? e.message.replace(/xkeysib-[A-Za-z0-9-]+/g, 'xkeysib-***') : String(e)));
