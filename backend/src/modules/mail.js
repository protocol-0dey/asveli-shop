'use strict';
// MODULE — outgoing e-mail (services/mailer.js). Settings, the service key and the suppression list are the owner's (secrets.mail):
// API keys never reach them (KEY_DENY 'secrets.'). Public unsubscribe and webhook endpoints are mounted on the public app.
const { db, audit } = require('../db');
const { E } = require('../engine/errors');
const mailer = require('../services/mailer');

module.exports.routes = (r, h) => {
  r.get('/mail/settings', h.need('secrets.mail'), (req, res) => res.json(mailer.view()));
  // Mailboxes and what each one is for — readable by the AI manager (context before writing), editable by the owner.
  r.get('/mail/identities', h.need('mail_identities.read'), (req, res) => res.json({ rows: mailer.identities() }));
  r.put('/mail/identities/:key', h.need('secrets.mail'), (req, res) => { const v = mailer.saveIdentity(req.params.key, req.body || {}, false); audit(req, 'mail.identity', `${v.key} ${v.email}`, req.user.username); res.json(v); });
  r.post('/mail/identities', h.need('secrets.mail'), (req, res) => { const b = req.body || {}; const v = mailer.saveIdentity(String(b.key || ''), b, true); audit(req, 'mail.identity', `+${v.key} ${v.email}`, req.user.username); res.status(201).json(v); });
  r.put('/mail/settings', h.need('secrets.mail'), (req, res) => {
    const b = req.body || {}, patch = {};
    for (const k of ['provider', 'from_email', 'from_name', 'reply_to', 'daily_limit', 'apiKey']) if (b[k] !== undefined) patch[k] = b[k];
    if (!Object.keys(patch).length) throw E.bad('nothing_to_update');
    const v = mailer.save(patch);
    audit(req, 'mail.settings', Object.keys(patch).map(k => (k === 'apiKey' ? 'apiKey=(changed)' : `${k}=${String(patch[k]).slice(0, 60)}`)).join(', '), req.user.username);
    res.json(v);
  });
  r.delete('/mail/settings/key', h.need('secrets.mail'), (req, res) => { audit(req, 'mail.settings', 'apiKey=(removed)', req.user.username); res.json(mailer.clearKey()); });
  r.post('/mail/settings/rotate-webhook', h.need('secrets.mail'), (req, res) => { audit(req, 'mail.settings', 'webhook token rotated', req.user.username); res.json(mailer.rotateHook()); });
  r.post('/mail/test', h.need('secrets.mail'), h.wrap(async (req, res) => {
    const to = (req.body || {}).to;
    const out = await mailer.send({ to, subject: 'ASVELI — test poczty', paragraphs: ['To jest wiadomość testowa z panelu ASVELI.', 'Jeśli ją widzisz, wysyłka działa poprawnie.'], kind: 'transactional', from: (req.body || {}).from || undefined });
    audit(req, 'mail.test', `${mailer.hash(to)} → ${out.status}`, req.user.username);
    res.json(out);
  }));
  r.get('/mail/suppressions', h.need('secrets.mail'), (req, res) => res.json({ rows: db.prepare('SELECT email, reason, source, at FROM mail_suppressions ORDER BY at DESC LIMIT 200').all() }));
  r.delete('/mail/suppressions/:email', h.need('secrets.mail'), (req, res) => {
    const e = String(req.params.email).toLowerCase(), row = db.prepare('SELECT reason FROM mail_suppressions WHERE email=?').get(e);
    if (!row) throw E.notFound();
    if (row.reason === 'complaint' || row.reason === 'unsubscribed') throw E.bad('cannot_unsuppress_' + row.reason);   // only the person can undo their own unsubscribe/complaint
    db.prepare('DELETE FROM mail_suppressions WHERE email=?').run(e); audit(req, 'mail.unsuppress', mailer.hash(e), req.user.username); res.json({ ok: true });
  });
  r.get('/mail/log', h.need('secrets.mail'), (req, res) => res.json({ rows: db.prepare('SELECT at, kind, to_domain, subject, status, error FROM mail_log ORDER BY id DESC LIMIT 100').all() }));
};
