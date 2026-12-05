#!/usr/bin/env node
'use strict';
/* Publish a queue of Shopify product GIDs (one per line, e.g. docs/publish-queue/tuszmarkt-1.txt):
   add them to the Online Store publication, then set status ACTIVE. Uses the admin's own Shopify client (no keys here).
   Only products that are DRAFT and tagged asveli-affiliate are touched; anything else is reported and skipped.
   The next sync pulls ACTIVE back and marks the products approved + human_verified (the owner's approval).

   Usage (from backend/, the owner must have said yes for this queue):
     node --env-file=.env ../ops/publish-queue.js <queue.txt> <publication gid>            dry run: check only
     node --env-file=.env ../ops/publish-queue.js <queue.txt> <publication gid> --apply    publish                     */
const fs = require('fs');
const path = require('path');
const client = require(path.resolve('src/services/shopify-client'));

const [file, pub, flag] = process.argv.slice(2);
const apply = flag === '--apply';
if (!file || !/^gid:\/\/shopify\/Publication\/\d+$/.test(pub || '')) { console.error('usage: publish-queue.js <queue.txt> <publication gid> [--apply]'); process.exit(2); }
const ids = [...new Set(fs.readFileSync(file, 'utf8').split('\n').map(s => s.trim()).filter(Boolean))];
const bad = ids.filter(id => !/^gid:\/\/shopify\/Product\/\d+$/.test(id));
if (bad.length) { console.error('not product gids:', bad.slice(0, 5)); process.exit(2); }
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

(async () => {
  // 1. check: DRAFT + asveli-affiliate + has the buy_url metafield
  const ok = [], skip = [];
  for (const part of chunks(ids, 100)) {
    const d = await client.gql(`query($ids: [ID!]!) { nodes(ids: $ids) { ... on Product { id status tags buyUrl: metafield(namespace: "custom", key: "buy_url") { value } } } }`, { ids: part });
    d.nodes.forEach((n, i) => {
      if (n && n.status === 'DRAFT' && n.tags.includes('asveli-affiliate') && n.buyUrl && n.buyUrl.value) ok.push(n.id);
      else skip.push(`${part[i]} ${n ? n.status + (n.buyUrl ? '' : ' no-buy_url') : 'missing'}`);
    });
  }
  console.log(`queue ${ids.length}: ready ${ok.length}, skipped ${skip.length}`); skip.slice(0, 20).forEach(s => console.log('  skip', s));
  if (!apply) { console.log('dry run, nothing changed (add --apply)'); return; }

  // 2. Online Store publication, 50 per publicationUpdate (Shopify limit), 2 per request
  let published = 0;
  for (const req of chunks(chunks(ok, 50), 2)) {   // 2x50 per request: 10x50 timed out on 2026-12-05
    const body = req.map((_, i) => `p${i}: publicationUpdate(id: $pub, input: { publishablesToAdd: $a${i} }) { userErrors { field message } }`).join('\n');
    const vars = { pub }; req.forEach((c, i) => { vars['a' + i] = c; });
    const d = await client.gql(`mutation($pub: ID!, ${req.map((_, i) => `$a${i}: [ID!]`).join(', ')}) { ${body} }`, vars);
    req.forEach((c, i) => { const e = d['p' + i].userErrors; if (e.length) console.log('  publish error', JSON.stringify(e)); else published += c.length; });
    process.stdout.write(`\rpublished ${published}/${ok.length}`);
  }
  console.log();

  // 3. status ACTIVE, 10 aliased productUpdate per request (bigger batches hit Shopify's limits)
  let active = 0; const failed = [];
  for (const part of chunks(ok, 10)) {
    const d = await client.gql(`mutation { ${part.map((id, i) => `u${i}: productUpdate(product: { id: ${JSON.stringify(id)}, status: ACTIVE }) { product { status } userErrors { message } }`).join('\n')} }`);
    part.forEach((id, i) => { const r = d['u' + i]; if (r.userErrors.length || !r.product || r.product.status !== 'ACTIVE') failed.push(`${id} ${JSON.stringify(r.userErrors)}`); else active++; });
    process.stdout.write(`\ractive ${active}/${ok.length}`);
  }
  console.log(); failed.slice(0, 20).forEach(f => console.log('  failed', f));
  console.log(`done: published ${published}, active ${active}, failed ${failed.length}, skipped ${skip.length}`);
})().catch(e => { console.error('\nERROR', e.code || '', e.message, JSON.stringify(e.extra || '')); process.exit(1); });
