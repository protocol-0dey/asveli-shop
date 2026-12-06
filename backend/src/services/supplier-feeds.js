'use strict';
/* Supplier feeds: the sellable catalogue comes from wholesalers' product feeds (XML / CSV), refreshed on a schedule.
   Formats: 'ceneo' (Ceneo XML <offers><o>), 'iof' (IdoSell IOF 3.0 <products><product>), 'xml' (any flat XML with a field map),
   'csv' (; or , delimited, UTF-8 or CP1250, with a column map).
   - Fetching: https only, no private/loopback hosts (SSRF), size and time limits. Credentials are sealed (owner only, write-only).
   - Price we sell at = max(cost × (1 + markup), cost + shipping + minimum profit); cost = supplier price + VAT when the feed is net.
     Delivery is free for the buyer, so shipping and the minimum profit must be inside the price.
   - New products are created as drafts (or sent for review when auto_submit is on): nothing goes on sale without a moderator.
   - Products that disappear from a feed get stock 0, never deleted; a feed that suddenly shrinks below half is not applied (broken feed).
   - Cards edited in the admin keep their text: a feed only refreshes price, cost and stock unless update_content is on. */
const crypto = require('crypto');
const dns = require('dns').promises;
const sax = require('sax');
const { db, audit } = require('../db');
const sec = require('../security');
const cfg = require('../config');
const R = require('../engine/resource');
const { E } = require('../engine/errors');
const { isPrivateIp } = require('./ai-settings');

db.exec(`CREATE TABLE IF NOT EXISTS m_supplier_items(feed_id INTEGER NOT NULL, ext_id TEXT NOT NULL, product_id INTEGER, hash TEXT, seen_at INTEGER,
  PRIMARY KEY(feed_id, ext_id))`);
// the sealed feed password/token lives outside the generic resource fields, so no list, form or export can ever show it
if (!db.prepare('PRAGMA table_info(m_supplier_feeds)').all().some(c => c.name === 'auth_secret')) db.exec('ALTER TABLE m_supplier_feeds ADD COLUMN auth_secret TEXT');

const MAX_BYTES = 300 * 1024 * 1024, MAX_CSV_BYTES = 60 * 1024 * 1024, TIMEOUT_MS = 10 * 60e3;
const AAD = id => 'supplier_feeds:' + id;
const SYSTEM = { internal: true, source: 'supplier_feed' };
const FIELDS = ['id', 'title', 'description', 'price', 'vat', 'stock', 'ean', 'brand', 'mpn', 'category', 'images', 'weight', 'url'];

/* ---------------------------------------------------------------- fetch */
async function checkUrl(raw) {
  let u; try { u = new URL(raw); } catch { throw E.bad('invalid_feed_url'); }
  if (u.username || u.password) throw E.bad('feed_url_credentials');          // credentials go into the sealed secret, never into the URL
  if (cfg.ai.allowPrivateHosts ? !['http:', 'https:'].includes(u.protocol) : u.protocol !== 'https:') throw E.bad('feed_url_must_be_https');
  if (!cfg.ai.allowPrivateHosts) {
    let addrs = []; try { addrs = await dns.lookup(u.hostname, { all: true }); } catch { /* none */ }
    if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) throw E.bad('feed_url_private_host');
  }
  return u;
}
function secretOf(feed) { if (!feed.auth_secret) return ''; try { return sec.open(feed.auth_secret, AAD(feed.id)); } catch { return ''; } }
async function open(feed) {
  const u = await checkUrl(feed.url), headers = { 'User-Agent': 'ASVELI-feed-import/1.0', Accept: '*/*' }, s = secretOf(feed);
  if (feed.auth_kind === 'basic') headers.Authorization = 'Basic ' + Buffer.from(`${feed.auth_user || ''}:${s}`).toString('base64');
  if (feed.auth_kind === 'header' && feed.auth_user) headers[feed.auth_user] = s;
  if (feed.auth_kind === 'query' && feed.auth_user) u.searchParams.set(feed.auth_user, s);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res; try { res = await fetch(u, { headers, signal: ctl.signal, redirect: 'error' }); } catch (e) { clearTimeout(t); throw E.bad(ctl.signal.aborted ? 'feed_timeout' : 'feed_unreachable'); }
  if (!res.ok) { clearTimeout(t); throw E.bad('feed_http_' + res.status); }
  return { res, done: () => clearTimeout(t) };
}
// streams the body; stops at the byte limit
async function* chunks(res, limit) {
  let n = 0;
  for await (const c of res.body) { n += c.length; if (n > limit) throw E.bad('feed_too_large'); yield c; }
}

/* ---------------------------------------------------------------- parse → normalised items */
const num = v => { if (v == null) return null; const s = String(v).trim().replace(/\s/g, '').replace(',', '.'); if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
const txt = (v, max) => { if (v == null) return null; const s = String(v).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); return s ? s.slice(0, max) : null; };

// One generic streaming XML walker: collects each <itemTag> element as a small tree {name, attrs, text, kids}.
function xmlItems(itemTag, onItem) {
  const p = sax.parser(false, { lowercase: true, trim: false, normalize: false });
  const stack = []; let cur = null;
  p.onopentag = n => {
    if (!cur && n.name === itemTag) { cur = { name: n.name, attrs: n.attributes, text: '', kids: [] }; stack.length = 0; stack.push(cur); return; }
    if (cur) { const k = { name: n.name, attrs: n.attributes, text: '', kids: [] }; stack[stack.length - 1].kids.push(k); stack.push(k); }
  };
  p.ontext = t => { if (cur && stack.length) stack[stack.length - 1].text += t; };
  p.oncdata = t => { if (cur && stack.length) stack[stack.length - 1].text += t; };
  p.onclosetag = () => { if (!cur) return; const k = stack.pop(); if (k === cur) { onItem(cur); cur = null; } };
  p.onerror = () => { p.error = null; p.resume(); };                          // tolerate broken entities in supplier feeds
  return p;
}
const kid = (n, name) => n.kids.find(k => k.name === name);
const kids = (n, name) => n.kids.filter(k => k.name === name);
// path like "name", "attrs/a[@name=EAN]", "@id", "price@gross", "imgs/main@url"
function pick(n, path) {
  if (!path) return null;
  let node = n; const [p, attr] = path.split('@');
  for (const seg of p.split('/').filter(Boolean)) {
    const m = /^([a-z0-9_:.-]+)(?:\[@([a-z0-9_:.-]+)=([^\]]+)\])?$/i.exec(seg); if (!m) return null;
    node = node.kids.find(k => k.name === m[1].toLowerCase() && (!m[2] || String(k.attrs[m[2].toLowerCase()] || '').toLowerCase() === m[3].toLowerCase()));
    if (!node) return null;
  }
  return attr ? (node.attrs[attr.toLowerCase()] ?? null) : node.text;
}
function pickAll(n, path) {                                                    // for images: every match of the last segment
  if (!path) return [];
  const [p, attr] = path.split('@'), segs = p.split('/').filter(Boolean), last = segs.pop();
  let node = n; for (const s of segs) { node = kid(node, s.toLowerCase()); if (!node) return []; }
  return kids(node, last.toLowerCase()).map(k => (attr ? k.attrs[attr.toLowerCase()] : k.text)).filter(Boolean);
}

const ceneoAttr = (o, ...names) => { const a = kid(o, 'attrs'); if (!a) return null; for (const nm of names) { const x = a.kids.find(k => String(k.attrs.name || '').toLowerCase() === nm.toLowerCase()); if (x && x.text.trim()) return x.text; } return null; };
const FORMATS = {
  ceneo: { tag: 'o', map: o => {
    const imgs = kid(o, 'imgs'), images = imgs ? [...kids(imgs, 'main'), ...kids(imgs, 'i')].map(k => k.attrs.url).filter(Boolean) : [];
    return { id: o.attrs.id, title: pick(o, 'name'), description: pick(o, 'desc'), price: o.attrs.price, vat: ceneoAttr(o, 'VAT', 'Stawka_VAT'), stock: o.attrs.stock,
      ean: ceneoAttr(o, 'EAN', 'GTIN', 'Kod_EAN'), brand: ceneoAttr(o, 'Producent', 'Marka', 'Brand'), mpn: ceneoAttr(o, 'Kod_producenta', 'MPN'),
      category: pick(o, 'cat'), images, weight: o.attrs.weight, weightUnit: 'kg', url: o.attrs.url };
  } },
  iof: { tag: 'product', map: p => {
    const d = kid(p, 'description'), name = d && (kids(d, 'name').find(k => /pol/i.test(k.attrs['xml:lang'] || '')) || kid(d, 'name'));
    const long = d && (kids(d, 'long_desc').find(k => /pol/i.test(k.attrs['xml:lang'] || '')) || kid(d, 'long_desc'));
    const size = kid(p, 'sizes') && kid(kid(p, 'sizes'), 'size'), price = kid(p, 'price') || (size && kid(size, 'price'));
    const stocks = size ? kids(size, 'stock').map(s => num(s.attrs.quantity)).filter(x => x != null) : [];
    const imgs = kid(p, 'images'), large = imgs && kid(imgs, 'large');
    return { id: p.attrs.id, title: name && name.text, description: long && long.text, price: price && (price.attrs.net ?? price.attrs.gross), net: !!(price && price.attrs.net != null),
      vat: p.attrs.vat, stock: stocks.length ? stocks.reduce((a, b) => a + b, 0) : null, ean: size && (size.attrs.code_producer || size.attrs.code_external),
      brand: kid(p, 'producer') && kid(p, 'producer').attrs.name, mpn: size && size.attrs.code, category: kid(p, 'category') && kid(p, 'category').attrs.name,
      images: large ? kids(large, 'image').map(k => k.attrs.url).filter(Boolean) : [], weight: size && size.attrs.weight, weightUnit: 'g', url: null };
  } },
  xml: { tag: null, map: (n, m) => {
    const o = {}; for (const f of FIELDS) o[f] = f === 'images' ? pickAll(n, m.images) : pick(n, m[f]); return o;
  } }
};

// CSV: whole text (CSV feeds are small); delimiter guessed from the header line
function parseCsvText(text) {
  const head = text.slice(0, text.indexOf('\n') + 1 || text.length), d = (head.match(/;/g) || []).length > (head.match(/,/g) || []).length ? ';' : (head.includes('\t') ? '\t' : ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}

// Reads the feed and calls onItem(normalised raw item). Returns {count}.
async function readFeed(feed, onItem, { limit } = {}) {
  const mapping = parseJson(feed.mapping, {});
  const { res, done } = await open(feed);
  let count = 0; const stopAt = limit || Infinity;
  try {
    if (feed.format === 'csv') {
      const bufs = []; for await (const c of chunks(res, MAX_CSV_BYTES)) bufs.push(c);
      const buf = Buffer.concat(bufs), utf = new TextDecoder('utf-8', { fatal: true });
      let text; try { text = utf.decode(buf); } catch { text = new TextDecoder(feed.encoding === 'iso-8859-2' ? 'iso-8859-2' : 'windows-1250').decode(buf); }
      const rows = parseCsvText(text.replace(/^﻿/, '')); const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
      const col = k => (mapping[k] ? head.indexOf(String(mapping[k]).toLowerCase()) : head.indexOf(k));
      for (const r of rows) {
        if (count >= stopAt) break;
        const o = {}; for (const f of FIELDS) { const i = col(f); o[f] = i < 0 ? null : r[i]; }
        o.images = o.images ? String(o.images).split(/[\s|,]+/).filter(Boolean) : [];
        onItem(o); count++;
      }
      return { count };
    }
    const fmt = FORMATS[feed.format]; if (!fmt) throw E.bad('unknown_feed_format');
    const tag = (fmt.tag || mapping.item || '').toLowerCase(); if (!tag) throw E.bad('mapping_needs_item');
    let stop = false;
    const p = xmlItems(tag, n => { if (stop) return; onItem(fmt.map(n, mapping)); count++; if (count >= stopAt) stop = true; });
    const dec = new TextDecoder('utf-8');
    for await (const c of chunks(res, MAX_BYTES)) { p.write(dec.decode(c, { stream: true })); if (stop) break; }
    if (!stop) p.write(dec.decode()).close();
    if (stop) { try { res.body.cancel(); } catch { /* fine */ } }
    return { count };
  } finally { done(); }
}

/* ---------------------------------------------------------------- price and product body */
function parseJson(s, d) { try { return s ? JSON.parse(s) : d; } catch { return d; } }
const cents = v => (v == null ? null : Math.round(v * 100));
function pricing(feed, it) {
  const p = num(it.price); if (p == null || p <= 0) return null;
  const vat = num(it.vat) ?? feed.vat_default ?? 23, net = it.net !== undefined ? it.net : !!feed.prices_are_net;
  const cost = Math.round(cents(p) * (net ? (100 + vat) / 100 : 1));
  if (feed.mode === 'affiliate') return { cost: null, price: cost, vat };          // the supplier's own price: no markup, nothing of ours added
  const byMarkup = Math.ceil(cost * (100 + (feed.markup_pct ?? 30)) / 100), byFloor = cost + (feed.shipping_cost || 0) + (feed.min_profit || 0);
  return { cost, price: Math.max(byMarkup, byFloor), vat };
}
const safeExt = s => String(s || '').trim().replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
function normalise(feed, raw) {
  const ext = safeExt(raw.id || raw.mpn || raw.ean); if (!ext) return { error: 'no_id' };
  const title = txt(raw.title, 200); if (!title || title.length < 3) return { ext, error: 'no_title' };
  const pr = pricing(feed, raw); if (!pr) return { ext, error: 'no_price' };
  if (feed.mode === 'affiliate' && !/^https:\/\/[^\s"'<>]{1,990}$/.test(String(raw.url || '').trim())) return { ext, error: 'no_buy_url' };
  // Nokaut-style feeds give availability as text: "out of stock" / "niedostępny" means 0, "in stock" means unknown quantity
  const textStock = /^\s*(out[\s_-]*of[\s_-]*stock|niedost[eę]pn[yae])\s*$/i.test(String(raw.stock ?? '')) ? 0 : null;
  const ean = String(raw.ean || '').replace(/\D/g, ''), stock = textStock ?? num(raw.stock), w = num(raw.weight);
  const images = (Array.isArray(raw.images) ? raw.images : []).map(String).filter(u => /^https:\/\/[^\s"'<>]+$/.test(u) && u.length < 240).slice(0, 8);
  while (images.length && JSON.stringify(images).length > 2000) images.pop();
  return { ext, item: {
    title, description: txt(raw.description, 20000), cost: pr.cost, price: pr.price, vat: pr.vat,
    stock: stock == null ? null : Math.max(0, Math.min(1e7, Math.floor(stock))), ean: /^\d{8,14}$/.test(ean) ? ean : null,
    brand: txt(raw.brand, 60), mpn: txt(raw.mpn, 80), category: txt(raw.category, 60), images,
    // Ceneo gives kg, IOF grams; a mapped feed: a decimal number is kg, a whole number grams
    weight_g: w == null || w < 0 ? null : Math.round((raw.weightUnit || (/[.,]/.test(String(raw.weight)) ? 'kg' : 'g')) === 'kg' ? w * 1000 : w),
    url: /^https:\/\/[^\s"'<>]{1,290}$/.test(String(raw.url || '')) ? String(raw.url) : null,
    buy_url: /^https:\/\/[^\s"'<>]{1,990}$/.test(String(raw.url || '').trim()) ? String(raw.url).trim() : null
  } };
}
const hashOf = it => crypto.createHash('sha1').update(JSON.stringify(it)).digest('hex');

/* ---------------------------------------------------------------- apply */
function warehouseFor(feed) {
  if (feed.warehouse_id && db.prepare('SELECT 1 FROM m_warehouses WHERE id=?').get(feed.warehouse_id)) return feed.warehouse_id;
  const w = R.create('warehouses', null, { name: ('Dropship: ' + feed.name).slice(0, 80), country: feed.country || 'PL', priority: 500 }, null, SYSTEM);
  db.prepare('UPDATE m_supplier_feeds SET warehouse_id=? WHERE id=?').run(w.id, feed.id);
  return w.id;
}
function setStock(pid, wid, qty) {
  const st = db.prepare('SELECT id, qty, reserved FROM m_stock WHERE product_id=? AND warehouse_id=?').get(pid, wid);
  if (!st) { R.create('stock', null, { product_id: pid, warehouse_id: wid, qty }, null, SYSTEM); return; }
  const next = Math.max(qty, st.reserved || 0); if (next !== st.qty) R.update('stock', st.id, null, { qty: next }, null, SYSTEM);
}
function createProduct(feed, ext, it) {
  const sku = `${feed.sku_prefix || 'F' + feed.id}-${ext}`.slice(0, 64);
  const body = { seller_id: feed.seller_id, sku, title: it.title, category: feed.category_default || it.category || 'Inne', price: it.price, cost: it.cost,
    supplier_name: feed.name.slice(0, 120), supplier_sku: (it.mpn || ext).slice(0, 80), external_id: `feed:${feed.id}:${ext}`.slice(0, 120),
    data_sources: JSON.stringify([{ fact: 'Цена, остаток и данные товара из фида поставщика', source_type: 'feed', source_ref: feed.name.slice(0, 120) }]) };
  if (it.description) body.description = it.description;
  if (it.ean) body.barcode = it.ean;
  if (it.brand) body.brand = it.brand;
  if (it.images.length) body.images = JSON.stringify(it.images);
  if (it.weight_g != null && it.weight_g <= 1e6) body.weight_g = it.weight_g;
  if (feed.mode === 'affiliate') { body.offer_type = 'affiliate'; body.buy_url = it.buy_url; delete body.cost; }
  else if (it.url) body.supplier_url = it.url;
  const p = R.create('products', null, body, null, SYSTEM);
  if (feed.auto_submit) try { db.prepare("UPDATE m_products SET status='pending_review', updated_at=? WHERE id=? AND status='draft'").run(Date.now(), p.id); } catch { /* stays a draft */ }
  return p.id;
}
function updateProduct(feed, pid, it) {
  const p = db.prepare('SELECT * FROM m_products WHERE id=?').get(pid); if (!p) return false;
  const body = {};
  if (feed.mode === 'affiliate') { if (p.buy_url !== it.buy_url && it.buy_url) body.buy_url = it.buy_url; }
  else if (p.cost !== it.cost) body.cost = it.cost;
  if (p.price !== it.price && !p.auto_reprice) body.price = it.price;                 // the repricer owns the price when it is on
  if (feed.update_content) {
    if (p.title !== it.title) body.title = it.title;
    if (it.description && p.description !== it.description) body.description = it.description;
    if (it.images.length && !p.images) body.images = JSON.stringify(it.images);
  }
  if (Object.keys(body).length) R.update('products', pid, null, body, null, SYSTEM);
  return Object.keys(body).length > 0;
}

/* ---------------------------------------------------------------- run */
const running = new Set();
async function run(feedId, { dry = false, by = 'system' } = {}) {
  const feed = db.prepare('SELECT * FROM m_supplier_feeds WHERE id=?').get(feedId); if (!feed) throw E.notFound();
  if (!dry && running.has(feed.id)) throw E.conflict('feed_running');
  const stats = { read: 0, created: 0, updated: 0, unchanged: 0, skipped: 0, zeroed: 0, errors: {}, sample: [] };
  const fail = (code, ext) => { stats.skipped++; const e = stats.errors[code] || (stats.errors[code] = { n: 0, ex: [] }); e.n++; if (ext && e.ex.length < 5) e.ex.push(ext); };
  if (dry) {
    await readFeed(feed, raw => { stats.read++; const r = normalise(feed, raw); if (r.error) return fail(r.error, r.ext); if (stats.sample.length < 20) stats.sample.push({ ext: r.ext, ...r.item, description: r.item.description ? r.item.description.slice(0, 160) : null }); }, { limit: 500 });
    return stats;
  }
  running.add(feed.id);
  const started = Date.now();
  try {
    const items = [];                                                              // read everything first: a broken feed must not half-apply
    await readFeed(feed, raw => { stats.read++; const r = normalise(feed, raw); if (r.error) fail(r.error, r.ext); else items.push(r); });
    const known = db.prepare('SELECT COUNT(*) c FROM m_supplier_items WHERE feed_id=? AND product_id IS NOT NULL').get(feed.id).c;
    if (known >= 20 && items.length < known / 2) throw E.bad('feed_shrank', { read: items.length, known });
    const wid = warehouseFor(feed), maxNew = feed.max_new_per_run || 500;
    const getLink = db.prepare('SELECT * FROM m_supplier_items WHERE feed_id=? AND ext_id=?');
    const upsert = db.prepare(`INSERT INTO m_supplier_items(feed_id, ext_id, product_id, hash, seen_at) VALUES(?,?,?,?,?)
      ON CONFLICT(feed_id, ext_id) DO UPDATE SET product_id=excluded.product_id, hash=excluded.hash, seen_at=excluded.seen_at`);
    const seen = new Set();
    for (const { ext, item } of items) {
      if (seen.has(ext)) continue; seen.add(ext);
      try {
        const link = getLink.get(feed.id, ext), h = hashOf(item);
        let pid = link && link.product_id && db.prepare('SELECT id FROM m_products WHERE id=?').get(link.product_id) ? link.product_id : null;
        if (!pid) {
          if (stats.created >= maxNew) { fail('max_new_per_run', ext); continue; }
          pid = createProduct(feed, ext, item); stats.created++;
        } else if (link.hash === h) { stats.unchanged++; upsert.run(feed.id, ext, pid, h, started); continue; }
        else if (updateProduct(feed, pid, item)) stats.updated++; else stats.unchanged++;
        if (item.stock != null) setStock(pid, wid, item.stock);
        upsert.run(feed.id, ext, pid, h, started);
      } catch (e) { fail(e.code || 'apply_failed', ext); }
    }
    // gone from the feed → out of stock (kept, never deleted)
    for (const g of db.prepare('SELECT product_id FROM m_supplier_items WHERE feed_id=? AND seen_at<? AND product_id IS NOT NULL').all(feed.id, started)) {
      try { setStock(g.product_id, wid, 0); stats.zeroed++; } catch { /* product removed meanwhile */ }
    }
    finish(feed.id, 'ok', stats, started);
    audit(null, 'supplier_feed.run', `#${feed.id} read ${stats.read} new ${stats.created} upd ${stats.updated} zero ${stats.zeroed} skip ${stats.skipped}`, by);
    return stats;
  } catch (e) {
    finish(feed.id, 'error: ' + String(e.code || e.message).slice(0, 80), stats, started);
    audit(null, 'supplier_feed.failed', `#${feed.id} ${e.code || e.message}`.slice(0, 200), by);
    throw e;
  } finally { running.delete(feed.id); }
}
function finish(id, status, stats, started) {
  db.prepare('UPDATE m_supplier_feeds SET last_run_at=?, last_status=?, last_stats=?, updated_at=? WHERE id=?')
    .run(started, status, JSON.stringify({ ...stats, sample: undefined, ms: Date.now() - started }).slice(0, 4000), Date.now(), id);
}

function setSecret(feed, secret) {
  if (secret === '' || secret === null) { db.prepare('UPDATE m_supplier_feeds SET auth_secret=NULL, auth_hint=NULL WHERE id=?').run(feed.id); return; }
  if (typeof secret !== 'string' || secret.length < 4 || secret.length > 500 || /[\u0000-\u001f]/.test(secret)) throw E.bad('invalid_secret');
  db.prepare('UPDATE m_supplier_feeds SET auth_secret=?, auth_hint=? WHERE id=?').run(sec.seal(secret, AAD(feed.id)), '••••' + secret.slice(-3), feed.id);
}

/* ---------------------------------------------------------------- schedule */
let timer = null;
function start() {
  if (timer) return;
  timer = setInterval(async () => {
    const due = db.prepare("SELECT id FROM m_supplier_feeds WHERE active=1 AND (last_run_at IS NULL OR last_run_at + interval_min*60000 <= ?) ORDER BY COALESCE(last_run_at,0) LIMIT 1").get(Date.now());
    if (!due || running.size) return;
    try { await run(due.id, { by: 'scheduler' }); } catch (e) { console.error('supplier feed', due.id, e.code || e.message); }
  }, 60e3);
  timer.unref();
}

module.exports = { run, readFeed, normalise, pricing, setSecret, start, checkUrl, parseCsvText, FIELDS };
