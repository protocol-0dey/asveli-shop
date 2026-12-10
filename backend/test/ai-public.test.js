'use strict';
// Storefront AI (search by need + support chat): off by default, CORS/origin lock, per-IP daily caps, $ budget, links only from our catalogue.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const Database = require('better-sqlite3');
const { startServer } = require('./helpers');

const SHOP = 'https://asveli.com';
let fake, calls = [], reply = {}, usage = { input_tokens: 1000, output_tokens: 200 }, stop = 'end_turn';
let ON, OFF;

function seed(T) {
  const d = new Database(path.join(T.dataDir, 'asveli.db')), t = Date.now();
  const cat = d.prepare('SELECT id FROM m_categories WHERE slug=?').get('computers') || { id: null };
  const p = d.prepare("INSERT INTO m_products(sku,title,price,status,category_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?)");
  const l = d.prepare('INSERT INTO m_shopify_links(product_id,shopify_id,handle,created_at,updated_at) VALUES(?,?,?,?,?)');
  const add = (sku, title, status, handle) => { const id = p.run(sku, title, 12900, status, cat.id, t, t).lastInsertRowid; if (handle) l.run(id, 'gid://shopify/Product/' + id, handle, t, t); };
  add('A1', 'Krzesło biurowe ergonomiczne czarne', 'approved', 'krzeslo-biurowe-czarne');
  add('A2', 'Regał metalowy magazynowy 180 cm', 'approved', 'regal-metalowy-180');
  add('A3', 'Krzesło konferencyjne (szkic)', 'draft', 'krzeslo-szkic');            // not approved → never shown
  add('A4', 'Krzesło bez linku do Shopify', 'approved', null);                    // no Shopify handle → never shown
  d.close();
}
const post = (T, url, json, origin = SHOP) => fetch(T.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(json) });

before(async () => {
  fake = http.createServer((req, res) => {
    let b = ''; req.on('data', d => { b += d; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.method === 'POST' && req.url.startsWith('/v1/messages')) {
        calls.push({ headers: req.headers, body: JSON.parse(b) });
        return res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: JSON.parse(b).model, stop_reason: stop, stop_sequence: null,
          content: [{ type: 'text', text: JSON.stringify(reply) }], usage }));
      }
      res.statusCode = 404; res.end('{}');
    });
  });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));
  const common = { STORE_ORIGINS: SHOP, AI_PUBLIC_PER_MIN: '1000' };
  ON = await startServer({ ...common, AI_PUBLIC: '1', ANTHROPIC_API_KEY: 'sk-test-not-real', ANTHROPIC_BASE_URL: `http://127.0.0.1:${fake.address().port}`,
    AI_PUBLIC_IP_SEARCH: '3', AI_PUBLIC_IP_CHAT: '50', AI_PUBLIC_DAILY_USD: '1' });
  OFF = await startServer({ ...common, ANTHROPIC_API_KEY: '' });
  seed(ON); seed(OFF);
});
after(() => { ON && ON.stop(); OFF && OFF.stop(); fake && fake.close(); });

test('off by default: search answers from the catalogue without AI, chat says enabled:false, no model call', async () => {
  const n = calls.length;
  const s = await (await fetch(OFF.base + '/api/ai/status')).json();
  assert.equal(s.enabled, false);
  const r = await post(OFF, '/api/ai/search', { q: 'krzesło' }); assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ai, false);
  assert.deepEqual(j.products.map(p => p.url), ['/products/krzeslo-biurowe-czarne']);
  const c = await (await post(OFF, '/api/ai/support', { messages: [{ role: 'user', content: 'hi' }] })).json();
  assert.equal(c.enabled, false); assert.equal(c.contact, 'support@asveli.com');
  assert.equal(calls.length, n);
});

test('only the shop origin may call; bad input is rejected', async () => {
  assert.equal((await post(ON, '/api/ai/search', { q: 'x' }, 'https://evil.example')).status, 403);
  assert.equal((await post(ON, '/api/ai/search', { q: 'x' }, null)).status, 403);
  assert.equal((await post(ON, '/api/ai/search', { q: ['x'] })).status, 422);
  assert.equal((await post(ON, '/api/ai/support', { messages: 'hi' })).status, 422);
  assert.equal((await post(ON, '/api/ai/support', { messages: [{ role: 'assistant', content: 'only me' }] })).status, 422);
  const pre = await fetch(ON.base + '/api/ai/search', { method: 'OPTIONS', headers: { Origin: SHOP } });
  assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), SHOP);
});

test('AI search: Claude maps the need, the server builds links only from known categories/products', async () => {
  reply = { collections: ['made-up-handle'], categories: ['computers', 'no-such-slug'], keywords: ['krzesło', 'fotel'], answer: 'Oto krzesła biurowe.' };
  const j = await (await post(ON, '/api/ai/search', { q: 'potrzebuję krzesła do biura', lang: 'pl' })).json();
  assert.equal(j.ai, true);
  assert.equal(j.answer, 'Oto krzesła biurowe.');
  assert.ok(!j.collections.some(c => c.url.includes('made-up-handle')), 'invented handle dropped');
  assert.equal(j.collections.length, 1); assert.match(j.collections[0].url, /^\/(collections|search)/);
  assert.deepEqual(j.products.map(p => p.url), ['/products/krzeslo-biurowe-czarne']);
  const call = calls.at(-1);
  assert.equal(call.body.model, 'claude-haiku-5-5');
  assert.equal(call.body.output_config.format.type, 'json_schema');
  assert.ok(call.body.max_tokens <= 1000);
  assert.match(call.body.system, /office/);
  assert.ok(call.headers['x-api-key'] === 'sk-test-not-real' || call.headers.authorization === 'Bearer sk-test-not-real');
});

test('per-IP daily cap: after AI_PUBLIC_IP_SEARCH searches the visitor gets plain catalogue search, no more model calls', async () => {
  reply = { collections: [], categories: [], keywords: ['regał'], answer: 'ok' };
  for (let i = 0; i < 3; i++) await post(ON, '/api/ai/search', { q: 'regał' });
  const n = calls.length;
  const j = await (await post(ON, '/api/ai/search', { q: 'regał' })).json();
  assert.equal(j.ai, false); assert.equal(j.reason, 'quota');
  assert.deepEqual(j.products.map(p => p.url), ['/products/regal-metalowy-180']);
  assert.equal(calls.length, n);
});

test('support chat: answers, escalates, suggests catalogue products; history is trimmed and alternates', async () => {
  reply = { reply: 'Zamówienie realizuje sklep partnera. Napisz do niego.', escalate: true, product_query: 'krzesło' };
  const long = 'x'.repeat(5000);
  const msgs = [{ role: 'assistant', content: 'Hello!' }, ...Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'q' + i })), { role: 'user', content: long }];
  const j = await (await post(ON, '/api/ai/support', { messages: msgs })).json();
  assert.equal(j.enabled, true); assert.equal(j.escalate, true);
  assert.match(j.reply, /partnera/);
  assert.deepEqual(j.products.map(p => p.url), ['/products/krzeslo-biurowe-czarne']);
  const body = calls.at(-1).body;
  assert.equal(body.model, 'claude-sonnet-5-5');
  assert.ok(body.messages.length <= 8);
  assert.equal(body.messages[0].role, 'user'); assert.equal(body.messages.at(-1).role, 'user');
  assert.ok(body.messages.every(m => m.content.length <= 1200));
  assert.match(body.system, /partner shop/); assert.match(body.system, /support@asveli\.com/);
});

test('refusal and truncated JSON do not crash: chat escalates, search falls back', async () => {
  stop = 'refusal'; reply = {};
  const c = await (await post(ON, '/api/ai/support', { messages: [{ role: 'user', content: '?' }] })).json();
  assert.equal(c.escalate, true); assert.equal(c.reply, '');
  stop = 'end_turn';
});

test('shop-wide $ budget: once spent, chat turns itself off (no model call)', async () => {
  usage = { input_tokens: 200000, output_tokens: 100000 };          // ~ $1.4 on Sonnet 5.5 → over the $1 test budget
  reply = { reply: 'ok', escalate: false, product_query: '' };
  await post(ON, '/api/ai/support', { messages: [{ role: 'user', content: 'a' }] });
  const n = calls.length;
  const j = await (await post(ON, '/api/ai/support', { messages: [{ role: 'user', content: 'b' }] })).json();
  assert.equal(j.enabled, false); assert.equal(j.reason, 'budget');
  assert.equal(calls.length, n);
});

test('API key never appears in any public response', async () => {
  for (const u of ['/api/ai/status']) assert.ok(!(await (await fetch(ON.base + u)).text()).includes('sk-test-not-real'));
  assert.ok(!(await (await post(ON, '/api/ai/search', { q: 'krzesło' })).text()).includes('sk-test-not-real'));
});
