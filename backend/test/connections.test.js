'use strict';
// «Подключения»: the owner stores a token / signs in with OAuth once; agents call the service through the server without seeing the
// token; writes from agents wait for the owner; only the connection's hosts are reachable; OAuth state is single-use; tokens refresh.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { startServer, Client } = require('./helpers');

let T, owner, fake, fport, key, seen = [];
const call = async (c, method, url, json) => { const r = await c.req(method, '/api/admin' + url, json === undefined ? {} : { json }); let j = null; try { j = await r.json(); } catch { /* none */ } return { s: r.status, j }; };
const asKey = async (method, url, json) => {
  const r = await fetch(T.adminBase + '/api/admin' + url, { method, headers: { Authorization: 'Bearer ' + key, ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json ? JSON.stringify(json) : undefined });
  return { s: r.status, j: await r.json().catch(() => null) };
};

before(async () => {
  fake = http.createServer((req, res) => {
    let b = ''; req.on('data', d => { b += d; }); req.on('end', () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, body: b });
      if (req.url === '/token') {
        const p = new URLSearchParams(b);
        if (p.get('client_secret') !== 'app-secret-123') { res.writeHead(401); return res.end('{}'); }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(p.get('grant_type') === 'refresh_token' ? { access_token: 'acc-2-refreshed', expires_in: 3600 } : { access_token: 'acc-1-zzzzzz', refresh_token: 'ref-1', expires_in: 1 }));
      }
      if (req.url.startsWith('/redirect')) { res.writeHead(302, { Location: 'http://169.254.169.254/' }); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, echo: req.headers.authorization }));        // a careless service echoing the token
    });
  });
  await new Promise(r => fake.listen(0, '127.0.0.1', r)); fport = fake.address().port;
  T = await startServer({ SESSION_SECRET: 'test-session-secret-0123456789abcdef-xyz', DATA_ENCRYPTION_KEY: 'test-data-key-0123456789abcdef-0123456789', JOBS: '0', AI_ALLOW_PRIVATE_HOSTS: '1' });
  owner = new Client(T.adminBase); await owner.login('alice', 'correct-horse-battery');
  key = (await call(owner, 'POST', '/apikeys', { name: 'Argon', role: 'sales_manager', days: 30 })).j.token;
});
after(() => { if (T) T.stop(); if (fake) fake.close(); });

test('token connection: agent reads without seeing the token, writes wait for the owner, other hosts are refused', async () => {
  const host = `localhost:${fport}`;
  const c = (await call(owner, 'POST', '/connections', { provider: 'custom_token', label: 'webePartners', hosts: host, header: 'Authorization', prefix: 'Bearer ' })).j;
  assert.equal(c.connected, false);
  assert.equal((await asKey('POST', '/connections', { provider: 'cloudflare' })).s, 403, 'agents cannot add connections');
  assert.equal((await asKey('PUT', `/connections/${c.id}/token`, { token: 'tok-secret-abcdef' })).s, 403, 'agents cannot set tokens');
  const v = (await call(owner, 'PUT', `/connections/${c.id}/token`, { token: 'tok-secret-abcdef' })).j;
  assert.equal(v.connected, true); assert.equal(v.secret_hint, '…cdef');

  const list = await asKey('GET', '/connections');
  assert.equal(list.s, 200); assert.ok(!JSON.stringify(list.j).includes('tok-secret'), 'list never carries the token');
  const r = await asKey('POST', `/connections/${c.id}/call`, { method: 'GET', path: '/stats', query: { from: '2026-11-01' } });
  assert.equal(r.s, 200); assert.equal(r.j.status, 200);
  assert.equal(seen.at(-1).auth, 'Bearer tok-secret-abcdef'); assert.equal(seen.at(-1).url, '/stats?from=2026-11-01');
  assert.equal(r.j.data.echo, 'Bearer [token]', 'an echoed token is masked');

  assert.equal((await asKey('POST', `/connections/${c.id}/call`, { path: '/x', host: 'evil.example.com' })).j.error, 'host_not_allowed');
  assert.equal((await asKey('POST', `/connections/${c.id}/call`, { path: '//evil.example.com/x' })).j.error, 'invalid_path');
  const red = await asKey('POST', `/connections/${c.id}/call`, { path: '/redirect' });
  assert.equal(red.j.status, 302, 'redirects are not followed');

  const n = seen.length;
  const w = await asKey('POST', `/connections/${c.id}/call`, { method: 'POST', path: '/links', body: { url: 'https://asveli.com' }, reason: 'deep link for Rajapack' });
  assert.equal(w.j.queued, true); assert.equal(seen.length, n, 'nothing sent before approval');
  assert.equal((await asKey('POST', `/connections/requests/${w.j.request_id}/approve`)).s, 403, 'agents cannot approve');
  const pend = (await call(owner, 'GET', '/connections/requests')).j.rows;
  assert.equal(pend[0].reason, 'deep link for Rajapack');
  const done = (await call(owner, 'POST', `/connections/requests/${w.j.request_id}/approve`)).j;
  assert.equal(done.status, 'done'); assert.equal(seen.at(-1).method, 'POST'); assert.equal(seen.at(-1).body, '{"url":"https://asveli.com"}');
  assert.equal((await asKey('GET', `/connections/requests/${w.j.request_id}`)).j.status, 'done');

  await call(owner, 'PATCH', `/connections/${c.id}`, { writes: 'deny' });
  assert.equal((await asKey('POST', `/connections/${c.id}/call`, { method: 'DELETE', path: '/links/1' })).s, 403);
  await call(owner, 'PATCH', `/connections/${c.id}`, { writes: 'allow' });
  assert.equal((await asKey('POST', `/connections/${c.id}/call`, { method: 'DELETE', path: '/links/1' })).j.status, 200);
  const log = (await call(owner, 'GET', '/audit?limit=200')).j;
  assert.ok(!JSON.stringify(log || {}).includes('tok-secret'), 'audit never has the token');
});

test('OAuth: PKCE sign-in through the admin callback, single-use state, refresh when expired', async () => {
  const base = `http://localhost:${fport}`;
  const c = (await call(owner, 'POST', '/connections', { provider: 'custom_oauth', label: 'Test OAuth', hosts: `localhost:${fport}`, auth_url: base + '/authorize', token_url: base + '/token' })).j;
  assert.equal((await call(owner, 'POST', `/connections/${c.id}/oauth/start`)).j.error, 'oauth_client_missing');
  await call(owner, 'PATCH', `/connections/${c.id}`, { client_id: 'my-app-id', client_secret: 'app-secret-123', scopes: 'read write' });
  const s = (await call(owner, 'POST', `/connections/${c.id}/oauth/start`)).j;
  const u = new URL(s.url);
  assert.equal(u.searchParams.get('client_id'), 'my-app-id'); assert.equal(u.searchParams.get('code_challenge_method'), 'S256'); assert.equal(u.searchParams.get('scope'), 'read write');
  assert.match(s.redirect_uri, /\/oauth\/connections\/callback$/);
  const state = u.searchParams.get('state');
  // the provider redirects the browser back without the admin cookie (SameSite=Strict)
  assert.equal((await fetch(`${T.adminBase}/oauth/connections/callback?state=forged&code=abc`)).status, 400);
  const ok = await fetch(`${T.adminBase}/oauth/connections/callback?state=${state}&code=abc`);
  assert.equal(ok.status, 200);
  const tokReq = new URLSearchParams(seen.at(-1).body);
  assert.equal(tokReq.get('code'), 'abc'); assert.ok(tokReq.get('code_verifier').length >= 43);
  assert.equal((await fetch(`${T.adminBase}/oauth/connections/callback?state=${state}&code=abc`)).status, 400, 'state is single-use');
  // the access token expires in 1 s: the next call refreshes it first
  await new Promise(r => setTimeout(r, 50));
  const r = await asKey('POST', `/connections/${c.id}/call`, { path: '/data' });
  assert.equal(r.j.status, 200);
  assert.equal(seen.at(-2).url, '/token'); assert.equal(new URLSearchParams(seen.at(-2).body).get('grant_type'), 'refresh_token');
  assert.equal(seen.at(-1).auth, 'Bearer acc-2-refreshed');
});

test('presets keep their fixed hosts; agents and keys never get secrets.connections', async () => {
  const c = (await call(owner, 'POST', '/connections', { provider: 'cloudflare', hosts: 'evil.example.com' })).j;
  assert.deepEqual(c.hosts, ['api.cloudflare.com']);
  assert.equal((await call(owner, 'PATCH', `/connections/${c.id}`, { hosts: 'evil.example.com' })).j.error, 'hosts_fixed_for_preset');
  const { can } = require('../src/iam/permissions');
  for (const role of ['sales_manager', 'store_manager', 'owner']) assert.equal(can({ role, active: 1, apiKey: true }, 'secrets.connections'), false);
  assert.equal(can({ role: 'store_manager', active: 1, apiKey: true }, 'connections.use'), true);
});

test('Basic auth tokens ("login:key") are encoded by the server and the key never echoes back', async () => {
  const c = (await call(owner, 'POST', '/connections', { provider: 'custom_token', label: 'basic', hosts: `localhost:${fport}`, header: 'Authorization', prefix: 'Basic ' })).j;
  await call(owner, 'PUT', `/connections/${c.id}/token`, { token: 'me@example.com:key-0123456789' });
  const r = await asKey('POST', `/connections/${c.id}/call`, { path: '/Wydawca/GetPrograms' });
  assert.equal(seen.at(-1).auth, 'Basic ' + Buffer.from('me@example.com:key-0123456789').toString('base64'));
  assert.ok(!JSON.stringify(r.j).includes('key-0123456789'));
});
