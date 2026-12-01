'use strict';
// Supplier feeds: Ceneo XML, IOF 3.0, CSV (CP1250) and a mapped XML become draft products with cost, price (markup or
// cost + shipping + minimum profit, whichever is higher) and dropship stock; reruns refresh price/stock, keep edited texts,
// zero what disappeared, refuse a feed that suddenly shrank; the feed password is sealed and owner-only.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { startServer, Client } = require('./helpers');

let T, owner, seller, feedSrv, feedBase;
const files = {};                       // path -> { body, type, auth }
const call = async (c, method, url, json) => { const r = await c.req(method, '/api/admin' + url, json === undefined ? {} : { json }); let j = null; try { j = await r.json(); } catch { /* none */ } return { s: r.status, j }; };
const ok = async (c, method, url, json, status) => { const r = await call(c, method, url, json); assert.ok(status ? r.s === status : r.s < 300, `${method} ${url} → ${r.s} ${JSON.stringify(r.j)}`); return r.j; };
const products = async prefix => (await ok(owner, 'GET', `/m/products?limit=100&q=${prefix}`)).rows.filter(p => p.sku.startsWith(prefix + '-')).sort((a, b) => a.sku.localeCompare(b.sku));

const ceneo = offers => `<?xml version="1.0" encoding="UTF-8"?><offers xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="1"><group name="other">${offers.map(o => `
  <o id="${o.id}" url="https://hurt.example.pl/p/${o.id}" price="${o.price}" avail="1" weight="0.25" stock="${o.stock}">
    <cat><![CDATA[Opakowania/Kartony]]></cat><name><![CDATA[${o.name}]]></name>
    <imgs><main url="https://hurt.example.pl/img/${o.id}.jpg"/><i url="https://hurt.example.pl/img/${o.id}-2.jpg"/></imgs>
    <desc><![CDATA[<p>${o.name} &ndash; mocny karton.</p>]]></desc>
    <attrs><a name="Producent"><![CDATA[PakPol]]></a><a name="EAN"><![CDATA[${o.ean || ''}]]></a><a name="Kod_producenta">K-${o.id}</a></attrs>
  </o>`).join('')}</group></offers>`;

before(async () => {
  feedSrv = http.createServer((req, res) => {
    const f = files[req.url.split('?')[0]];
    if (!f) { res.writeHead(404); return res.end(); }
    if (f.auth && req.headers.authorization !== f.auth) { res.writeHead(401); return res.end(); }
    res.writeHead(200, { 'Content-Type': f.type || 'application/xml' }); res.end(f.body);
  });
  await new Promise(r => feedSrv.listen(0, '127.0.0.1', r));
  feedBase = `http://127.0.0.1:${feedSrv.address().port}`;
  T = await startServer({ SESSION_SECRET: 'test-session-secret-0123456789abcdef-xyz', DATA_ENCRYPTION_KEY: 'test-data-key-0123456789abcdef-0123456789', JOBS: '0', AI_ALLOW_PRIVATE_HOSTS: '1' });
  owner = new Client(T.adminBase); await owner.login('alice', 'correct-horse-battery');
  seller = await ok(owner, 'POST', '/m/sellers', { name: 'ASVELI B2B', country: 'PL', legal_name: 'ASVELI Sp. z o.o.', tax_id: 'PL1234567890', passport_no: 'AB1234567', bank_iban: 'PL61109010140000071219812874', email: 'b2b@example.com', address: 'ul. Prosta 1, Warszawa, PL' }, 201);
  for (const a of ['kyc_submit', 'kyc_approve', 'activate']) await ok(owner, 'POST', `/m/sellers/${seller.id}/do/${a}`, {});
});
after(() => { if (T) T.stop(); if (feedSrv) feedSrv.close(); });

test('Ceneo feed: dry run writes nothing; a run creates drafts with cost, price floor, stock, EAN and images', async () => {
  files['/ceneo.xml'] = { body: ceneo([{ id: 'K100', name: 'Karton klapowy 300x200x100', price: '2.00', stock: 120, ean: '5901234123457' }, { id: 'K200', name: 'Karton klapowy 600x400x400', price: '40.00', stock: 5 }, { id: 'X1', name: '', price: '3', stock: 1 }]) };
  const feed = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'PakPol Hurt', seller_id: seller.id, format: 'ceneo', url: feedBase + '/ceneo.xml', markup_pct: 30, shipping_cost: 1500, min_profit: 500, sku_prefix: 'PAK' }, 201);
  const dry = await ok(owner, 'POST', `/m/supplier_feeds/${feed.id}/do/dry_run`, {});
  assert.equal(dry.read, 3); assert.equal(dry.sample.length, 2); assert.equal(dry.errors.no_title.n, 1);
  // cheap box: cost 2.00 net + 23 % = 2.46; markup gives 3.20 but cost + shipping 15 + profit 5 = 22.46 wins (free delivery must pay for itself)
  assert.deepEqual([dry.sample[0].cost, dry.sample[0].price], [246, 2246]);
  // big box: 40 net → 49.20; markup 63.96 vs floor 69.20 → 69.20
  assert.deepEqual([dry.sample[1].cost, dry.sample[1].price], [4920, 6920]);
  assert.equal(dry.sample[0].weight_g, 250); assert.equal(dry.sample[0].ean, '5901234123457');
  assert.equal((await products('PAK')).length, 0, 'dry run writes nothing');

  const r = await ok(owner, 'POST', `/m/supplier_feeds/${feed.id}/do/run_now`, {});
  assert.equal(r.created, 2); assert.equal(r.skipped, 1);
  const [a, b] = await products('PAK');
  assert.equal(a.sku, 'PAK-K100'); assert.equal(a.status, 'draft'); assert.equal(a.cost, 246); assert.equal(a.price, 2246);
  assert.equal(a.barcode, '5901234123457'); assert.equal(a.brand, 'PakPol'); assert.equal(a.supplier_name, 'PakPol Hurt'); assert.equal(a.supplier_sku, 'K-K100');
  assert.equal(JSON.parse(a.images).length, 2); assert.match(a.description, /mocny karton/); assert.doesNotMatch(a.description, /<p>/);
  assert.equal(a.stock_qty, 120); assert.equal(b.stock_qty, 5);
  const f = await ok(owner, 'GET', `/m/supplier_feeds/${feed.id}`);
  assert.equal(f.last_status, 'ok'); assert.ok(f.warehouse_id); assert.equal(f.auth_secret, undefined);
});

test('rerun: price and stock follow the feed, an edited title stays, a vanished product goes to stock 0, a shrunken feed is refused', async () => {
  const feed = (await ok(owner, 'GET', '/m/supplier_feeds?limit=10')).rows.find(x => x.name === 'PakPol Hurt');
  const [a] = await products('PAK');
  await ok(owner, 'PATCH', `/m/products/${a.id}`, { title: 'Karton klapowy 30×20×10 cm (5 warstw)' });
  files['/ceneo.xml'] = { body: ceneo([{ id: 'K100', name: 'Karton klapowy 300x200x100', price: '2.50', stock: 80, ean: '5901234123457' }]) };
  const r = await ok(owner, 'POST', `/m/supplier_feeds/${feed.id}/do/run_now`, {});
  assert.equal(r.updated, 1); assert.equal(r.zeroed, 1);
  const [a2, b2] = await products('PAK');
  assert.equal(a2.title, 'Karton klapowy 30×20×10 cm (5 warstw)'); assert.equal(a2.cost, 308); assert.equal(a2.price, 2308); assert.equal(a2.stock_qty, 80);
  assert.equal(b2.stock_qty, 0, 'gone from the feed → out of stock, not deleted');

  // a big feed that suddenly comes back nearly empty is not applied
  const many = Array.from({ length: 30 }, (_, i) => ({ id: 'M' + i, name: 'Taśma pakowa ' + i, price: '1.00', stock: 10 }));
  files['/many.xml'] = { body: ceneo(many) };
  const big = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Taśmy', seller_id: seller.id, format: 'ceneo', url: feedBase + '/many.xml', sku_prefix: 'TAS' }, 201);
  assert.equal((await ok(owner, 'POST', `/m/supplier_feeds/${big.id}/do/run_now`, {})).created, 30);
  files['/many.xml'] = { body: ceneo(many.slice(0, 3)) };
  const bad = await call(owner, 'POST', `/m/supplier_feeds/${big.id}/do/run_now`, {});
  assert.equal(bad.s, 400); assert.equal(bad.j.error, 'feed_shrank');
  assert.ok((await products('TAS')).every(p => p.stock_qty === 10), 'nothing zeroed by a broken feed');
  assert.match((await ok(owner, 'GET', `/m/supplier_feeds/${big.id}`)).last_status, /feed_shrank/);
});

test('IOF 3.0, CSV in CP1250 and a mapped XML are read; basic auth uses the sealed password, which is never shown', async () => {
  files['/iof/full.xml'] = { auth: 'Basic ' + Buffer.from('asveli:tajne-haslo-123').toString('base64'), body: `<?xml version="1.0" encoding="UTF-8"?>
<offer file_format="IOF" version="3.0"><products currency="PLN" language="pol">
  <product id="501" type="regular" vat="23.0"><producer id="1" name="Raw-Pol"/><category id="7" name="BHP/Rękawice"/>
    <description><name xml:lang="pol"><![CDATA[Rękawice robocze nitrylowe]]></name><long_desc xml:lang="pol"><![CDATA[<b>Rękawice</b> odporne na oleje.]]></long_desc></description>
    <price gross="12.30" net="10.00"/>
    <sizes><size id="uniw" code="RN-501" code_producer="5900000000017" weight="80"><price gross="12.30" net="10.00"/><stock id="1" quantity="300"/><stock id="2" quantity="20"/></size></sizes>
    <images><large><image url="https://hurt.example.pl/501.jpg"/></large></images>
  </product></products></offer>` };
  const iof = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Raw-Pol', seller_id: seller.id, format: 'iof', url: feedBase + '/iof/full.xml', auth_kind: 'basic', auth_user: 'asveli', markup_pct: 40, sku_prefix: 'RAW' }, 201);
  assert.equal((await call(owner, 'POST', `/m/supplier_feeds/${iof.id}/do/dry_run`, {})).j.error, 'feed_http_401');
  await ok(owner, 'POST', `/m/supplier_feeds/${iof.id}/do/set_secret`, { secret: 'tajne-haslo-123' });
  const got = await ok(owner, 'GET', `/m/supplier_feeds/${iof.id}`);
  assert.equal(got.auth_hint, '••••123'); assert.ok(!JSON.stringify(got).includes('tajne'));
  assert.equal((await ok(owner, 'POST', `/m/supplier_feeds/${iof.id}/do/run_now`, {})).created, 1);
  const [g] = await products('RAW');
  assert.equal(g.title, 'Rękawice robocze nitrylowe'); assert.equal(g.cost, 1230); assert.equal(g.price, 1722); assert.equal(g.stock_qty, 320);
  assert.equal(g.barcode, '5900000000017'); assert.equal(g.weight_g, 80); assert.equal(g.description, 'Rękawice odporne na oleje.');

  // CSV exported from a Polish ERP: CP1250, semicolons, comma decimals, gross prices
  files['/cennik.csv'] = { type: 'text/csv' }; files['/cennik.csv'].body = Buffer.concat([Buffer.from('Indeks;Nazwa;Cena brutto;Stan;EAN\r\nP-1;P'), Buffer.from([0xb3]), Buffer.from('yn do mycia pod'), Buffer.from([0xb3, 0xf3]), Buffer.from('g 5 l;25,90;14;5901111111110\r\n')]);
  const cf = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Chemia', seller_id: seller.id, format: 'csv', url: feedBase + '/cennik.csv', prices_are_net: false, markup_pct: 20,
    mapping: JSON.stringify({ id: 'Indeks', title: 'Nazwa', price: 'Cena brutto', stock: 'Stan', ean: 'EAN' }), category_default: 'Chemia profesjonalna', sku_prefix: 'CHE' }, 201);
  assert.equal((await ok(owner, 'POST', `/m/supplier_feeds/${cf.id}/do/run_now`, {})).created, 1);
  const [c] = await products('CHE');
  assert.equal(c.title, 'Płyn do mycia podłóg 5 l'); assert.equal(c.cost, 2590); assert.equal(c.price, 3108); assert.equal(c.stock_qty, 14); assert.equal(c.category, 'Chemia profesjonalna');

  // any flat XML with a field map
  files['/custom.xml'] = { body: '<katalog><towar><kod>T-9</kod><nazwa>Folia stretch 23 µm</nazwa><cena_netto>19.99</cena_netto><ilosc>7</ilosc><zdjecia><zdjecie>https://hurt.example.pl/t9.jpg</zdjecie></zdjecia></towar></katalog>' };
  const xf = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Folie', seller_id: seller.id, format: 'xml', url: feedBase + '/custom.xml', sku_prefix: 'FOL', markup_pct: 50,
    mapping: JSON.stringify({ item: 'towar', id: 'kod', title: 'nazwa', price: 'cena_netto', stock: 'ilosc', images: 'zdjecia/zdjecie' }) }, 201);
  assert.equal((await ok(owner, 'POST', `/m/supplier_feeds/${xf.id}/do/run_now`, {})).created, 1);
  const [x] = await products('FOL');
  assert.equal(x.cost, 2459); assert.equal(x.price, 3689); assert.equal(x.stock_qty, 7); assert.deepEqual(JSON.parse(x.images), ['https://hurt.example.pl/t9.jpg']);
  assert.equal((await call(owner, 'PATCH', `/m/supplier_feeds/${xf.id}`, { mapping: '{"password":"x"}' })).s, 400);
});

test('AI keys can run feeds but never set or read a feed password', () => {
  const { can } = require('../src/iam/permissions');
  const key = role => ({ role, active: 1, apiKey: true });
  assert.equal(can(key('sales_manager'), 'supplier_feeds.write'), true);
  assert.equal(can(key('store_manager'), 'supplier_feeds.write'), true);
  assert.equal(can(key('sales_manager'), 'secrets.supplier_feeds'), false);
  assert.equal(can({ role: 'owner', active: 1 }, 'secrets.supplier_feeds'), true);
});

test('affiliate feed: the supplier price as is (no markup, no shipping floor), the partner link, no cost; a product without a link is skipped', async () => {
  files['/aff.xml'] = { body: ceneo([{ id: 'R1', name: 'Taśma pakowa brązowa 48 mm', price: '4.99', stock: 500, ean: '5901234123457' }]).replace('url="https://hurt.example.pl/p/R1"', 'url="https://track.example-network.pl/c?p=7&u=rajapack-R1"') };
  files['/aff-nolink.xml'] = { body: ceneo([{ id: 'R2', name: 'Folia bąbelkowa 50 cm', price: '29.90', stock: 3 }]).replace(/ url="[^"]*"/, '') };
  const f = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Rajapack (Webepartners)', seller_id: seller.id, format: 'ceneo', mode: 'affiliate', url: feedBase + '/aff.xml',
    prices_are_net: false, markup_pct: 30, shipping_cost: 1500, min_profit: 500, sku_prefix: 'RAJ' }, 201);
  assert.equal((await ok(owner, 'POST', `/m/supplier_feeds/${f.id}/do/run_now`, {})).created, 1);
  const [p] = await products('RAJ');
  assert.equal(p.offer_type, 'affiliate'); assert.equal(p.price, 499); assert.equal(p.cost, null);
  assert.equal(p.buy_url, 'https://track.example-network.pl/c?p=7&u=rajapack-R1'); assert.equal(p.supplier_url, null);
  const g = await ok(owner, 'POST', '/m/supplier_feeds', { name: 'Bez linków', seller_id: seller.id, format: 'ceneo', mode: 'affiliate', url: feedBase + '/aff-nolink.xml', sku_prefix: 'NOL' }, 201);
  const dry = await ok(owner, 'POST', `/m/supplier_feeds/${g.id}/do/dry_run`, {});
  assert.equal(dry.errors.no_buy_url.n, 1);
});
