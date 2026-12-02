'use strict';
// Outgoing e-mail: owner-only settings with a write-only key, test mail through the service, marketing only with consent and with
// an unsubscribe link + one-click headers, suppression from the service webhook (secret token) and from the unsubscribe page.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { startServer, Client } = require('./helpers');

let T, owner, fake, got = [];
const call = async (c, method, url, json) => { const r = await c.req(method, '/api/admin' + url, json === undefined ? {} : { json }); let j = null; try { j = await r.json(); } catch { /* none */ } return { s: r.status, j }; };

before(async () => {
  fake = http.createServer((req, res) => {
    let b = ''; req.on('data', d => { b += d; }); req.on('end', () => {
      if (req.headers['api-key'] !== 'xkeysib-test-0123456789abcdef') { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end('{"code":"unauthorized"}'); }
      got.push(JSON.parse(b)); res.writeHead(201, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ messageId: '<m' + got.length + '@brevo>' }));
    });
  });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  T = await startServer({ SESSION_SECRET: 'test-session-secret-0123456789abcdef-xyz', DATA_ENCRYPTION_KEY: 'test-data-key-0123456789abcdef-0123456789', JOBS: '0',
    AI_ALLOW_PRIVATE_HOSTS: '1', MAIL_BREVO_URL: `http://127.0.0.1:${fake.address().port}/v3/smtp/email` });
  owner = new Client(T.adminBase); await owner.login('alice', 'correct-horse-battery');
});
after(() => { if (T) T.stop(); if (fake) fake.close(); });

test('settings: the key is write-only, a test mail goes through the service from the configured sender', async () => {
  assert.equal((await call(owner, 'POST', '/mail/test', { to: 'me@example.com' })).j.error, 'mail_not_configured');
  const v = (await call(owner, 'PUT', '/mail/settings', { provider: 'brevo', from_email: 'orders@asveli.com', from_name: 'ASVELI', reply_to: 'support@asveli.com', apiKey: 'xkeysib-test-0123456789abcdef' })).j;
  assert.equal(v.key_set, true); assert.equal(v.key_hint, '…cdef'); assert.ok(!JSON.stringify(v).includes('xkeysib'));
  assert.match(v.webhook_url, /\/api\/mail\/webhook\/brevo\?token=/);
  const r = await call(owner, 'POST', '/mail/test', { to: 'Me@Example.com' });
  assert.equal(r.j.status, 'sent');
  const m = got.at(-1);
  assert.deepEqual(m.sender, { name: 'ASVELI', email: 'orders@asveli.com' }); assert.deepEqual(m.to, [{ email: 'me@example.com' }]);
  assert.deepEqual(m.replyTo, { email: 'support@asveli.com' }); assert.equal(m.headers, undefined, 'transactional mail has no unsubscribe header');
  assert.match(m.htmlContent, /wiadomość testowa/);
  const log = (await call(owner, 'GET', '/mail/log')).j.rows;
  assert.equal(log[0].status, 'sent'); assert.equal(log[0].to_domain, 'example.com'); assert.ok(!JSON.stringify(log).includes('me@'));
  assert.equal((await call(owner, 'PUT', '/mail/settings', { from_email: 'not an email' })).s, 400);
});

test('the service webhook (secret token) and the unsubscribe page (confirm, then POST) suppress addresses', async () => {
  const crypto = require('crypto');
  const mkey = Buffer.from(crypto.hkdfSync('sha256', 'test-session-secret-0123456789abcdef-xyz', 'asveli-backend-v1', 'mail-unsubscribe', 32));
  const unsub = e => `/api/mail/unsubscribe?e=${encodeURIComponent(e)}&t=${crypto.createHmac('sha256', mkey).update('unsub:' + e).digest('base64url').slice(0, 32)}`;
  // consent: only subscribers get marketing
  const sub = await fetch(T.base + '/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://asveli.pl' }, body: JSON.stringify({ email: 'fan@example.com', site: 'asveli.pl', lang: 'pl' }) });
  assert.ok(sub.status < 300, 'subscribe ' + sub.status);
  const v = (await call(owner, 'GET', '/mail/settings')).j;
  const token = new URL(v.webhook_url).searchParams.get('token');

  // the webhook needs the secret token
  const hook = (q, body) => fetch(`${T.base}/api/mail/webhook/brevo${q}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await hook('?token=wrong', { event: 'hard_bounce', email: 'x@example.com' })).status, 401);
  const ok = await (await hook('?token=' + token, [{ event: 'hard_bounce', email: 'Bounce@Example.com' }, { event: 'delivered', email: 'fine@example.com' }, { event: 'spam', email: 'fan@example.com' }])).json();
  assert.equal(ok.suppressed, 2);
  const sup = (await call(owner, 'GET', '/mail/suppressions')).j.rows.map(r => `${r.email}:${r.reason}`).sort();
  assert.deepEqual(sup, ['bounce@example.com:hard_bounce', 'fan@example.com:complaint']);
  // a hard bounce stops transactional mail too
  assert.equal((await call(owner, 'POST', '/mail/test', { to: 'bounce@example.com' })).j.status, 'suppressed');
  // a complaint cannot be lifted by the admin; a bounce can
  assert.equal((await call(owner, 'DELETE', '/mail/suppressions/fan@example.com')).s, 400);
  assert.equal((await call(owner, 'DELETE', '/mail/suppressions/bounce@example.com')).s, 200);

  // unsubscribe link: GET only shows a confirm form (mail scanners), POST unsubscribes; a forged token is refused
  await fetch(T.base + '/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://asveli.pl' }, body: JSON.stringify({ email: 'fan2@example.com', site: 'asveli.pl' }) });
  const page = await fetch(T.base + unsub('fan2@example.com'));
  assert.equal(page.status, 200); assert.match(await page.text(), /<form method="post">/);
  assert.ok(!(await call(owner, 'GET', '/mail/suppressions')).j.rows.some(r => r.email === 'fan2@example.com'), 'GET alone does not unsubscribe');
  assert.equal((await fetch(T.base + unsub('fan2@example.com').replace(/t=[^&]+/, 't=' + 'A'.repeat(32)), { method: 'POST' })).status, 400);
  const done = await fetch(T.base + unsub('fan2@example.com'), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' });
  assert.equal(done.status, 200);
  assert.ok((await call(owner, 'GET', '/mail/suppressions')).j.rows.some(r => r.email === 'fan2@example.com' && r.reason === 'unsubscribed'));
  const subs = (await call(owner, 'GET', '/subscribers?limit=50')).j;
  assert.ok(!JSON.stringify(subs).includes('fan2@example.com'), 'unsubscribed address leaves the list');
});

test('API keys never reach mail settings', () => {
  const { can } = require('../src/iam/permissions');
  for (const role of ['sales_manager', 'store_manager', 'marketing']) assert.equal(can({ role, active: 1, apiKey: true }, 'secrets.mail'), false);
});

test('mailboxes: each address has a purpose for people and AI; the sender is chosen per message, news@ only for marketing', async () => {
  const ids = (await call(owner, 'GET', '/mail/identities')).j.rows;
  assert.deepEqual(ids.map(r => r.key), ['orders', 'info', 'partners', 'support', 'news']);
  assert.ok(ids.every(r => r.purpose && r.email.endsWith('@asveli.com')));
  assert.deepEqual(ids.find(r => r.key === 'news').kinds, ['marketing']);
  const r = await call(owner, 'POST', '/mail/test', { to: 'me@example.com', from: 'info' });
  assert.equal(r.j.status, 'sent'); assert.deepEqual(got.at(-1).sender, { name: 'ASVELI', email: 'info@asveli.com' });
  assert.equal((await call(owner, 'POST', '/mail/test', { to: 'me@example.com', from: 'news' })).j.error, 'sender_not_for_transactional');
  assert.equal((await call(owner, 'POST', '/mail/test', { to: 'me@example.com', from: 'nope' })).j.error, 'unknown_sender');
  const v = (await call(owner, 'PUT', '/mail/identities/info', { purpose: 'Первое письмо поставщику.', rules: 'Лично, без рассылок.' })).j;
  assert.equal(v.purpose, 'Первое письмо поставщику.');
  // the AI manager reads purposes, cannot edit them
  const k = (await call(owner, 'POST', '/apikeys', { name: 'Argon', role: 'store_manager', days: 1 })).j.token;
  const get = await fetch(T.adminBase + '/api/admin/mail/identities', { headers: { Authorization: 'Bearer ' + k } });
  assert.equal(get.status, 200);
  const put = await fetch(T.adminBase + '/api/admin/mail/identities/info', { method: 'PUT', headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: '{"purpose":"x"}' });
  assert.equal(put.status, 403);
});
