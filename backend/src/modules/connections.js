'use strict';
// MODULE — «Подключения» (services/connections.js): the owner signs in to outside services once; agents use them through this server.
// Setting tokens, OAuth sign-in and approving changes are the owner's (secrets.connections — API keys never get 'secrets.').
// Reading the list and calling a service: connections.read / connections.use (the AI manager's roles have them).
const { audit } = require('../db');
const { E } = require('../engine/errors');
const svc = require('../services/connections');

const redirectUri = req => `${req.protocol}://${req.get('host')}/oauth/connections/callback`;

module.exports.routes = (r, h) => {
  r.get('/connections', h.need('connections.read'), (req, res) => res.json({ rows: svc.list(), providers: svc.providers(), redirect_uri: redirectUri(req) }));
  r.post('/connections', h.need('secrets.connections'), (req, res) => {
    const v = svc.create(req.body || {}, req.user.username); audit(req, 'connections.create', `#${v.id} ${v.provider} ${v.label}`); res.status(201).json(v);
  });
  r.patch('/connections/:id', h.need('secrets.connections'), (req, res) => {
    const b = req.body || {}, v = svc.update(h.id(req.params.id), b);
    audit(req, 'connections.update', `#${v.id} ` + Object.keys(b).map(k => (k === 'client_secret' ? 'client_secret=(changed)' : `${k}=${String(Array.isArray(b[k]) ? b[k].join(' ') : b[k]).slice(0, 60)}`)).join(', '));
    res.json(v);
  });
  r.put('/connections/:id/token', h.need('secrets.connections'), (req, res) => {
    const v = svc.setToken(h.id(req.params.id), (req.body || {}).token); audit(req, 'connections.token', `#${v.id} token=(changed)`); res.json(v);
  });
  r.post('/connections/:id/oauth/start', h.need('secrets.connections'), (req, res) => res.json({ url: svc.oauthStart(h.id(req.params.id), redirectUri(req), req.user.username), redirect_uri: redirectUri(req) }));
  r.post('/connections/:id/disconnect', h.need('secrets.connections'), (req, res) => { const v = svc.disconnect(h.id(req.params.id)); audit(req, 'connections.disconnect', `#${v.id}`); res.json(v); });
  r.delete('/connections/:id', h.need('secrets.connections'), (req, res) => { const id = h.id(req.params.id); audit(req, 'connections.delete', `#${id}`); res.json(svc.remove(id)); });
  r.post('/connections/:id/test', h.need('connections.use'), h.wrap(async (req, res) => res.json(await svc.test(h.id(req.params.id), req.user))));
  r.post('/connections/:id/call', h.need('connections.use'), h.wrap(async (req, res) => res.json(await svc.call(h.id(req.params.id), req.user, req.body || {}))));
  r.get('/connections/requests', h.need('connections.read'), (req, res) => {
    const s = String(req.query.status || 'pending'); if (!['pending', 'done', 'rejected', 'failed', 'running', 'all'].includes(s)) throw E.bad('invalid_status');
    res.json({ rows: svc.requests(s) });
  });
  r.get('/connections/requests/:rid', h.need('connections.read'), (req, res) => { const q = svc.request(h.id(req.params.rid)); if (!q) throw E.notFound(); res.json(q); });
  r.post('/connections/requests/:rid/approve', h.need('secrets.connections'), h.wrap(async (req, res) => res.json(await svc.decide(h.id(req.params.rid), true, req.user))));
  r.post('/connections/requests/:rid/reject', h.need('secrets.connections'), h.wrap(async (req, res) => res.json(await svc.decide(h.id(req.params.rid), false, req.user))));
};

// Mounted on the admin listener outside /api/admin: the provider redirects the browser here, and the SameSite=Strict session
// cookie is not sent on that cross-site navigation — the single-use state (10 min, created by the owner's own start call) is the check.
module.exports.callback = async (req, res) => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let ok = true, text;
  try { const v = await svc.oauthCallback(req.query || {}); text = `Готово: «${v.label}» подключено. Можно закрыть эту вкладку.`; }
  catch (e) { ok = false; text = 'Не получилось подключить: ' + (e.code || 'error') + (e.extra && e.extra.detail ? ` (${e.extra.detail})` : '') + '. Вернитесь в админку и нажмите «Войти» ещё раз.'; }
  res.status(ok ? 200 : 400).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' })
    .send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ASVELI</title><body style="font-family:sans-serif;padding:24px;background:#111;color:#eee"><p>${esc(text)}</p><p><a style="color:#7cf" href="/admin/">Вернуться в админку</a></p></body>`);
};
