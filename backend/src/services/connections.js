'use strict';
/* «Подключения» — the owner signs in to an outside service once (OAuth button or a pasted API token); after that the AI
   manager (Argon) and Claude work with that service through this server, never seeing the token.
   - Tokens are sealed (AES-256-GCM, DATA_ENCRYPTION_KEY, AAD bound to the connection id) and write-only.
   - Calls go only to the hosts of that service (https, public address, no redirects followed), with the token added here.
   - Reading (GET/HEAD) is allowed to roles with connections.use. Anything that changes data (POST/PUT/PATCH/DELETE) from an API key
     becomes a request the owner approves in the admin — unless the owner switched that connection to "writes allowed".
   - Every call is written to the audit log (method, host, path — never the query string or the token).
   OAuth: authorization code + PKCE; the callback lands on the admin listener (loopback, through the owner's SSH tunnel),
   checked by a single-use state that expires in 10 minutes. */
const crypto = require('crypto');
const dns = require('dns').promises;
const net = require('net');
const { db, audit } = require('../db');
const sec = require('../security');
const cfg = require('../config');
const { E } = require('../engine/errors');
const { isPrivateIp } = require('./ai-settings');
const PRIV = !!(cfg.ai && cfg.ai.allowPrivateHosts);

db.exec(`CREATE TABLE IF NOT EXISTS m_connections(id INTEGER PRIMARY KEY, provider TEXT NOT NULL, label TEXT NOT NULL, kind TEXT NOT NULL,
  hosts TEXT NOT NULL, header TEXT, prefix TEXT, oauth TEXT, scopes TEXT, secret TEXT, secret_hint TEXT, expires_at INTEGER,
  writes TEXT NOT NULL DEFAULT 'approve', status TEXT NOT NULL DEFAULT 'new', last_used_at INTEGER, last_error TEXT,
  created_at INTEGER NOT NULL, created_by TEXT);
CREATE TABLE IF NOT EXISTS m_connection_requests(id INTEGER PRIMARY KEY, connection_id INTEGER NOT NULL, method TEXT NOT NULL, host TEXT NOT NULL,
  path TEXT NOT NULL, body TEXT, content_type TEXT, reason TEXT, requested_by TEXT, status TEXT NOT NULL DEFAULT 'pending',
  result_status INTEGER, result TEXT, created_at INTEGER NOT NULL, decided_by TEXT, decided_at INTEGER);
CREATE TABLE IF NOT EXISTS m_connection_states(state TEXT PRIMARY KEY, connection_id INTEGER NOT NULL, verifier TEXT NOT NULL,
  redirect_uri TEXT NOT NULL, username TEXT, created_at INTEGER NOT NULL);`);

/* Presets. kind: token (pasted API token) | oauth2. Hosts are fixed for presets; 'custom_*' lets the owner set them. */
const PROVIDERS = {
  cloudflare: { label: 'Cloudflare (DNS, почта домена)', kind: 'token', hosts: ['api.cloudflare.com'], header: 'Authorization', prefix: 'Bearer ',
    test: '/client/v4/user/tokens/verify', help: 'dash.cloudflare.com → My Profile → API Tokens → Create Token (шаблон «Edit zone DNS», только зона asveli.com).' },
  brevo: { label: 'Brevo (рассылки, контакты)', kind: 'token', hosts: ['api.brevo.com'], header: 'api-key', prefix: '',
    test: '/v3/account', help: 'app.brevo.com → SMTP & API → API Keys → Generate.' },
  awin: { label: 'Awin (партнёрская сеть)', kind: 'token', hosts: ['api.awin.com'], header: 'Authorization', prefix: 'Bearer ',
    test: '/accounts', help: 'ui.awin.com → профиль → API Credentials.' },
  google: { label: 'Google: Search Console, Analytics, Merchant Center', kind: 'oauth2',
    hosts: ['www.googleapis.com', 'searchconsole.googleapis.com', 'analyticsdata.googleapis.com', 'analyticsadmin.googleapis.com', 'merchantapi.googleapis.com', 'shoppingcontent.googleapis.com'],
    auth_url: 'https://accounts.google.com/o/oauth2/v2/auth', token_url: 'https://oauth2.googleapis.com/token',
    scopes: { 'https://www.googleapis.com/auth/webmasters.readonly': 'Search Console — чтение', 'https://www.googleapis.com/auth/webmasters': 'Search Console — изменения (sitemap)',
      'https://www.googleapis.com/auth/analytics.readonly': 'Analytics — чтение', 'https://www.googleapis.com/auth/content': 'Merchant Center' },
    default_scopes: ['https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/analytics.readonly'],
    // POST endpoints that only read (reports) — not changes, so they need no approval
    read_post: [/^\/webmasters\/v3\/sites\/[^/]+\/searchAnalytics\/query$/, /^\/v1beta\/properties\/\d+:(runReport|batchRunReports|runRealtimeReport|runPivotReport)$/, /^\/v1\/urlInspection\/index:inspect$/],
    extra: { access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true' },
    test: '/webmasters/v3/sites', help: 'console.cloud.google.com → APIs & Services → Credentials → OAuth client ID (Web application). Redirect URI — адрес ниже.' },
  meta: { label: 'Facebook / Instagram (страница магазина)', kind: 'oauth2', hosts: ['graph.facebook.com'],
    auth_url: 'https://www.facebook.com/v21.0/dialog/oauth', token_url: 'https://graph.facebook.com/v21.0/oauth/access_token',
    scopes: { pages_show_list: 'список страниц', pages_read_engagement: 'статистика страниц', pages_manage_posts: 'публикации на странице', instagram_basic: 'Instagram — профиль', instagram_content_publish: 'Instagram — публикации' },
    default_scopes: ['pages_show_list', 'pages_read_engagement'], test: '/v21.0/me', help: 'developers.facebook.com → My Apps → Create App (Business) → Facebook Login. Valid OAuth Redirect URI — адрес ниже.' },
  linkedin: { label: 'LinkedIn (страница компании)', kind: 'oauth2', hosts: ['api.linkedin.com'],
    auth_url: 'https://www.linkedin.com/oauth/v2/authorization', token_url: 'https://www.linkedin.com/oauth/v2/accessToken',
    scopes: { openid: 'вход', profile: 'профиль', w_member_social: 'публикации' }, default_scopes: ['openid', 'profile'], test: '/v2/userinfo',
    help: 'linkedin.com/developers → Create app → Auth → Authorized redirect URL — адрес ниже.' },
  custom_token: { label: 'Другой сервис с API-токеном (webePartners, TradeTracker, Convertiser, Admitad…)', kind: 'token', custom: true,
    help: 'Хост API и заголовок — из документации сервиса. Токен — из кабинета сервиса. Для входа «логин + ключ» (Basic, например webePartners) поставьте префикс «Basic » и вставьте токен в виде логин:ключ.' },
  webepartners: { label: 'webePartners (партнёрская сеть)', kind: 'token', hosts: ['api2.webepartners.pl'], header: 'Authorization', prefix: 'Basic ',
    test: '/Wydawca/GetPrograms', help: 'panel.webepartners.pl → Dostęp API → Nowy klucz. В поле токена вставьте: ваш_e-mail:ключ (одной строкой, через двоеточие).' },
  custom_oauth: { label: 'Другой сервис с входом OAuth 2.0', kind: 'oauth2', custom: true, help: 'Адреса авторизации и токена — из документации сервиса.' }
};

const WRITE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const METHODS = new Set(['GET', 'HEAD', ...WRITE]);
const HOST = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+(:\d{2,5})?$/;
const HEADER = /^[A-Za-z0-9-]{1,40}$/;
const PASS_HEADERS = ['content-type', 'accept', 'soapaction'];
const MAX_RESP = 512 * 1024, TIMEOUT = 20000;
const aad = id => `connections:${id}`;
const now = () => Date.now();

const row = id => { const r = db.prepare('SELECT * FROM m_connections WHERE id=?').get(id); if (!r) throw E.notFound(); return r; };
const json = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
function view(r) {
  const p = PROVIDERS[r.provider] || {}, o = json(r.oauth, {});
  return { id: r.id, provider: r.provider, provider_label: p.label || r.provider, label: r.label, kind: r.kind, hosts: json(r.hosts, []),
    header: r.header, scopes: json(r.scopes, []), connected: !!r.secret, secret_hint: r.secret_hint, expires_at: r.expires_at,
    writes: r.writes, status: r.status, last_used_at: r.last_used_at, last_error: r.last_error, created_at: r.created_at,
    oauth: r.kind === 'oauth2' ? { client_id: o.client_id || '', client_secret_set: !!o.client_secret, auth_url: o.auth_url || p.auth_url, token_url: o.token_url || p.token_url } : undefined,
    pending: db.prepare("SELECT COUNT(*) c FROM m_connection_requests WHERE connection_id=? AND status='pending'").get(r.id).c };
}
const list = () => db.prepare('SELECT * FROM m_connections ORDER BY id').all().map(view);
const providers = () => Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, { label: p.label, kind: p.kind, custom: !!p.custom, hosts: p.hosts || [],
  scopes: p.scopes || null, default_scopes: p.default_scopes || [], help: p.help }]));

function checkHosts(v) {
  const a = (Array.isArray(v) ? v : String(v || '').split(/[\s,]+/)).map(x => String(x).trim().toLowerCase()).filter(Boolean);
  if (!a.length || a.length > 8 || a.some(h => !(HOST.test(h) || (PRIV && /^localhost:\d{2,5}$/.test(h))))) throw E.bad('invalid_hosts');
  return [...new Set(a)];
}
function checkUrl(v, name) {
  let u; try { u = new URL(String(v)); } catch { throw E.bad('invalid_' + name); }
  const okProto = u.protocol === 'https:' || (PRIV && u.protocol === 'http:');
  if (!okProto || u.username || u.password || u.hash || String(v).length > 300) throw E.bad('invalid_' + name);
  return u.toString();
}
function checkScopes(p, v) {
  const a = (Array.isArray(v) ? v : String(v || '').split(/[\s,]+/)).map(String).filter(Boolean);
  if (a.length > 20 || a.some(s => !/^[A-Za-z0-9_.:/-]{1,120}$/.test(s))) throw E.bad('invalid_scopes');
  if (p.scopes && !p.custom && a.some(s => !p.scopes[s])) throw E.bad('unknown_scope');
  return [...new Set(a)];
}

function create(b, who) {
  const p = PROVIDERS[b.provider]; if (!p) throw E.bad('invalid_provider');
  const label = String(b.label || p.label).replace(/[\r\n<>]/g, '').trim().slice(0, 80) || b.provider;
  const hosts = p.custom ? checkHosts(b.hosts) : p.hosts;
  let header = null, prefix = null, oauth = null, scopes = [];
  if (p.kind === 'token') {
    header = p.custom ? String(b.header || 'Authorization') : p.header; if (!HEADER.test(header) || /^(host|cookie|content-length)$/i.test(header)) throw E.bad('invalid_header');
    prefix = p.custom ? String(b.prefix ?? 'Bearer ') : p.prefix; if (prefix.length > 20 || /[\r\n]/.test(prefix)) throw E.bad('invalid_prefix');
  } else {
    oauth = p.custom ? { auth_url: checkUrl(b.auth_url, 'auth_url'), token_url: checkUrl(b.token_url, 'token_url') } : {};
    scopes = checkScopes(p, b.scopes === undefined ? p.default_scopes : b.scopes);
  }
  const r = db.prepare('INSERT INTO m_connections(provider,label,kind,hosts,header,prefix,oauth,scopes,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(b.provider, label, p.kind, JSON.stringify(hosts), header, prefix, oauth && JSON.stringify(oauth), JSON.stringify(scopes), now(), who);
  return view(row(r.lastInsertRowid));
}

function update(id, b) {
  const r = row(id), p = PROVIDERS[r.provider] || {};
  if (b.label !== undefined) db.prepare('UPDATE m_connections SET label=? WHERE id=?').run(String(b.label).replace(/[\r\n<>]/g, '').trim().slice(0, 80) || r.label, id);
  if (b.writes !== undefined) { if (!['approve', 'allow', 'deny'].includes(b.writes)) throw E.bad('invalid_writes'); db.prepare('UPDATE m_connections SET writes=? WHERE id=?').run(b.writes, id); }
  if (b.hosts !== undefined) { if (!p.custom) throw E.bad('hosts_fixed_for_preset'); db.prepare('UPDATE m_connections SET hosts=? WHERE id=?').run(JSON.stringify(checkHosts(b.hosts)), id); }
  if (r.kind === 'oauth2') {
    const o = json(r.oauth, {});
    if (b.scopes !== undefined) db.prepare('UPDATE m_connections SET scopes=? WHERE id=?').run(JSON.stringify(checkScopes(p, b.scopes)), id);
    if (b.client_id !== undefined) { const v = String(b.client_id).trim(); if (!/^[A-Za-z0-9._@:-]{4,200}$/.test(v)) throw E.bad('invalid_client_id'); o.client_id = v; }
    if (b.client_secret) { const v = String(b.client_secret).trim(); if (v.length < 6 || v.length > 400 || /[\s]/.test(v)) throw E.bad('invalid_client_secret'); o.client_secret = sec.seal(v, aad(id) + ':client'); }
    if (p.custom && b.auth_url !== undefined) o.auth_url = checkUrl(b.auth_url, 'auth_url');
    if (p.custom && b.token_url !== undefined) o.token_url = checkUrl(b.token_url, 'token_url');
    db.prepare('UPDATE m_connections SET oauth=? WHERE id=?').run(JSON.stringify(o), id);
  }
  return view(row(id));
}

function setToken(id, token) {
  const r = row(id); if (r.kind !== 'token') throw E.bad('use_oauth_sign_in');
  if (typeof token !== 'string' || token.length < 8 || token.length > 4000 || /[\s\u0000-\u001f]/.test(token)) throw E.bad('invalid_token');
  db.prepare("UPDATE m_connections SET secret=?, secret_hint=?, status='connected', last_error=NULL WHERE id=?").run(sec.seal(JSON.stringify({ token }), aad(id)), '…' + token.slice(-4), id);
  return view(row(id));
}
function disconnect(id) {
  row(id);
  db.prepare("UPDATE m_connections SET secret=NULL, secret_hint=NULL, expires_at=NULL, status='new' WHERE id=?").run(id);
  db.prepare("UPDATE m_connection_requests SET status='rejected', decided_by='system', decided_at=? WHERE connection_id=? AND status='pending'").run(now(), id);
  return view(row(id));
}
function remove(id) { disconnect(id); db.prepare('DELETE FROM m_connections WHERE id=?').run(id); return { ok: true }; }

/* ---------- OAuth 2.0 (authorization code + PKCE) ---------- */
const b64 = buf => buf.toString('base64url');
function oauthCfg(r) {
  const p = PROVIDERS[r.provider] || {}, o = json(r.oauth, {});
  const c = { auth_url: o.auth_url || p.auth_url, token_url: o.token_url || p.token_url, client_id: o.client_id, extra: p.extra || {} };
  if (!c.client_id || !o.client_secret) throw E.bad('oauth_client_missing');
  c.client_secret = sec.open(o.client_secret, aad(r.id) + ':client');
  return c;
}
function oauthStart(id, redirectUri, username) {
  const r = row(id); if (r.kind !== 'oauth2') throw E.bad('not_oauth');
  const c = oauthCfg(r);
  db.prepare('DELETE FROM m_connection_states WHERE created_at<?').run(now() - 600000);
  const state = b64(crypto.randomBytes(24)), verifier = b64(crypto.randomBytes(48));
  db.prepare('INSERT INTO m_connection_states(state,connection_id,verifier,redirect_uri,username,created_at) VALUES(?,?,?,?,?,?)').run(state, id, verifier, redirectUri, username, now());
  const u = new URL(c.auth_url);
  const q = { response_type: 'code', client_id: c.client_id, redirect_uri: redirectUri, scope: json(r.scopes, []).join(' '), state,
    code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', ...c.extra };
  for (const [k, v] of Object.entries(q)) if (v) u.searchParams.set(k, v);
  return u.toString();
}
async function tokenRequest(c, params) {
  const res = await fetch(c.token_url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(TIMEOUT),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, ...params }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw E.bad('oauth_token_failed', { detail: String(j.error_description || j.error || res.status).slice(0, 120) });
  return j;
}
function storeTokens(r, j, prev = {}) {
  const t = { access: j.access_token, refresh: j.refresh_token || prev.refresh || null, type: j.token_type || 'Bearer' };
  const exp = j.expires_in ? now() + Number(j.expires_in) * 1000 : null;
  db.prepare("UPDATE m_connections SET secret=?, secret_hint=?, expires_at=?, status='connected', last_error=NULL WHERE id=?")
    .run(sec.seal(JSON.stringify(t), aad(r.id)), 'OAuth' + (t.refresh ? ' + refresh' : ''), exp, r.id);
  return t;
}
async function oauthCallback(q) {
  const state = String(q.state || '');
  const st = state && db.prepare('SELECT * FROM m_connection_states WHERE state=?').get(state);
  if (st) db.prepare('DELETE FROM m_connection_states WHERE state=?').run(state);             // single use
  if (!st || now() - st.created_at > 600000) throw E.bad('oauth_state_invalid');
  const r = row(st.connection_id);
  if (q.error) { db.prepare('UPDATE m_connections SET last_error=? WHERE id=?').run(String(q.error).slice(0, 120), r.id); throw E.bad('oauth_denied', { detail: String(q.error).slice(0, 80) }); }
  if (!q.code || String(q.code).length > 2000) throw E.bad('oauth_code_missing');
  const j = await tokenRequest(oauthCfg(r), { grant_type: 'authorization_code', code: String(q.code), redirect_uri: st.redirect_uri, code_verifier: st.verifier });
  storeTokens(r, j);
  audit(null, 'connections.oauth', `#${r.id} ${r.provider} connected`, st.username);
  return view(row(r.id));
}
async function secretFor(r) {
  if (!r.secret) throw E.bad('not_connected');
  const s = JSON.parse(sec.open(r.secret, aad(r.id)));
  if (r.kind === 'token') {
    // HTTP Basic (e.g. webePartners: login = e-mail, password = API key): the owner pastes "login:key", the server encodes it
    if ((r.prefix || '').trim().toLowerCase() === 'basic' && s.token.includes(':')) return { header: r.header, value: 'Basic ' + Buffer.from(s.token).toString('base64'), raw: s.token.slice(s.token.indexOf(':') + 1) };
    return { header: r.header, value: (r.prefix || '') + s.token, raw: s.token };
  }
  if (r.expires_at && r.expires_at - 60000 < now()) {
    if (!s.refresh) { db.prepare("UPDATE m_connections SET status='expired' WHERE id=?").run(r.id); throw E.bad('oauth_expired_sign_in_again'); }
    const t = storeTokens(r, await tokenRequest(oauthCfg(r), { grant_type: 'refresh_token', refresh_token: s.refresh }), s);
    return { header: 'Authorization', value: 'Bearer ' + t.access, raw: t.access };
  }
  return { header: 'Authorization', value: 'Bearer ' + s.access, raw: s.access };
}

/* ---------- the proxy ---------- */
async function target(r, host, p, query) {
  const hosts = json(r.hosts, []);
  const h = String(host || hosts[0] || '').toLowerCase();
  if (!hosts.includes(h)) throw E.bad('host_not_allowed');
  const s = String(p || '');
  if (!s.startsWith('/') || s.startsWith('//') || s.length > 2000 || /[\s\\]|%2e%2e|\.\.\//i.test(s) || s.includes('#')) throw E.bad('invalid_path');
  const u = new URL(`${PRIV && /:\d+$/.test(h) ? 'http' : 'https'}://${h}${s}`);
  if (u.host !== h) throw E.bad('invalid_path');
  if (query && typeof query === 'object') for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) u.searchParams.set(String(k).slice(0, 80), String(v).slice(0, 500));
  if (!PRIV) {
    let addrs = []; try { addrs = net.isIP(u.hostname) ? [{ address: u.hostname }] : await dns.lookup(u.hostname, { all: true }); } catch { /* none */ }
    if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) throw E.bad('private_host');
  }
  return u;
}
async function send(r, { method, url, body, contentType, headers }) {
  const auth = await secretFor(r);
  const hd = { Accept: 'application/json, text/xml, */*;q=0.5', 'User-Agent': 'ASVELI-connections/1' };
  for (const [k, v] of Object.entries(headers || {})) if (PASS_HEADERS.includes(k.toLowerCase()) && typeof v === 'string' && v.length < 200 && !/[\r\n]/.test(v)) hd[k] = v;
  let payload;
  if (body !== undefined && body !== null && !['GET', 'HEAD'].includes(method)) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    hd['Content-Type'] = contentType || (typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json');
    if (Buffer.byteLength(payload) > 256 * 1024) throw E.bad('body_too_large');
  }
  hd[auth.header] = auth.value;
  let res;
  try { res = await fetch(url, { method, headers: hd, body: payload, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT) }); }
  catch (e) { db.prepare('UPDATE m_connections SET last_error=? WHERE id=?').run('network: ' + String(e.message).slice(0, 100), r.id); throw E.bad('upstream_unreachable'); }
  const buf = Buffer.from(await res.arrayBuffer());
  let text = buf.subarray(0, MAX_RESP).toString('utf8');
  for (const s of [auth.raw, auth.value]) if (s && s.length >= 8) text = text.split(s).join('[token]');   // a service echoing the token must not leak it
  const ct = res.headers.get('content-type') || '';
  let data = text; if (/json/.test(ct)) { try { data = JSON.parse(text); } catch { /* keep text */ } }
  db.prepare('UPDATE m_connections SET last_used_at=?, last_error=? WHERE id=?').run(now(), res.status >= 400 ? `HTTP ${res.status}` : null, r.id);
  if (res.status === 401 && r.kind === 'oauth2') db.prepare("UPDATE m_connections SET status='expired' WHERE id=?").run(r.id);
  return { status: res.status, content_type: ct, truncated: buf.length > MAX_RESP, location: res.status >= 300 && res.status < 400 ? res.headers.get('location') : undefined, data };
}

/* The single entry point. user = req.user. Returns the response, or {queued:true, request_id} when the owner must approve. */
async function call(id, user, a) {
  const r = row(id);
  const method = String(a.method || 'GET').toUpperCase(); if (!METHODS.has(method)) throw E.bad('invalid_method');
  const u = await target(r, a.host, a.path, a.query);
  const where = `#${r.id} ${method} ${u.host}${u.pathname}`;
  const readPost = method === 'POST' && ((PROVIDERS[r.provider] || {}).read_post || []).some(re => re.test(u.pathname));
  if (WRITE.has(method) && !readPost && user.apiKey) {
    if (r.writes === 'deny') throw E.forbidden('writes_disabled_for_this_connection');
    if (r.writes !== 'allow') {
      const body = a.body === undefined ? null : (typeof a.body === 'string' ? a.body : JSON.stringify(a.body));
      if (body && Buffer.byteLength(body) > 64 * 1024) throw E.bad('body_too_large');
      const q = db.prepare('INSERT INTO m_connection_requests(connection_id,method,host,path,body,content_type,reason,requested_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
        .run(r.id, method, u.host, u.pathname + u.search, body, typeof a.body === 'string' ? (a.content_type || null) : null, String(a.reason || '').slice(0, 500), user.username, now());
      audit(null, 'connections.request', `${where} → owner approval #${q.lastInsertRowid}`, user.username);
      return { queued: true, request_id: Number(q.lastInsertRowid), note: 'Изменение ждёт подтверждения владельца в админке (Подключения).' };
    }
  }
  const out = await send(r, { method, url: u.toString(), body: a.body, contentType: a.content_type, headers: a.headers });
  audit(null, 'connections.call', `${where} → ${out.status}`, user.username);
  return out;
}
async function test(id, user) {
  const r = row(id), p = PROVIDERS[r.provider] || {};
  if (!p.test) return { ok: !!r.secret, note: 'нет тестового адреса для этого сервиса' };
  const out = await call(id, user, { method: 'GET', path: p.test });
  return { ok: out.status < 400, status: out.status };
}

const requests = (status = 'pending') => db.prepare(`SELECT q.id, q.connection_id, c.label, q.method, q.host, q.path, q.reason, q.requested_by, q.status, q.result_status, q.created_at, q.decided_by, q.decided_at,
  substr(q.body,1,4000) body FROM m_connection_requests q JOIN m_connections c ON c.id=q.connection_id WHERE ?='all' OR q.status=? ORDER BY q.id DESC LIMIT 100`).all(status, status);
async function decide(reqId, approve, user) {
  const q = db.prepare('SELECT * FROM m_connection_requests WHERE id=?').get(reqId); if (!q) throw E.notFound();
  if (q.status !== 'pending') throw E.bad('already_decided');
  if (!approve) { db.prepare("UPDATE m_connection_requests SET status='rejected', decided_by=?, decided_at=? WHERE id=?").run(user.username, now(), reqId); audit(null, 'connections.reject', `request #${reqId}`, user.username); return { status: 'rejected' }; }
  db.prepare("UPDATE m_connection_requests SET status='running', decided_by=?, decided_at=? WHERE id=?").run(user.username, now(), reqId);
  const r = row(q.connection_id);
  try {
    const sl = q.path.indexOf('?'), u = await target(r, q.host, sl < 0 ? q.path : q.path.slice(0, sl));
    if (sl >= 0) u.search = q.path.slice(sl);
    const body = q.body === null ? undefined : (q.content_type ? q.body : json(q.body, q.body));
    const out = await send(r, { method: q.method, url: u.toString(), body, contentType: q.content_type || undefined });
    db.prepare("UPDATE m_connection_requests SET status='done', result_status=?, result=? WHERE id=?").run(out.status, JSON.stringify(out.data).slice(0, 4000), reqId);
    audit(null, 'connections.approve', `request #${reqId} #${r.id} ${q.method} ${q.host} → ${out.status}`, user.username);
    return { status: 'done', result: out };
  } catch (e) {
    db.prepare("UPDATE m_connection_requests SET status='failed', result=? WHERE id=?").run(String(e.code || e.message).slice(0, 300), reqId);
    throw e;
  }
}
const request = id => db.prepare('SELECT id, connection_id, method, host, path, reason, requested_by, status, result_status, substr(result,1,4000) result, created_at, decided_by, decided_at FROM m_connection_requests WHERE id=?').get(id);

module.exports = { PROVIDERS, providers, list, view: id => view(row(id)), create, update, setToken, disconnect, remove, oauthStart, oauthCallback, call, test, requests, decide, request };
