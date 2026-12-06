'use strict';
// Nokaut-style feeds (webePartners: Leifheit, Jan Nowak, 2drink) give stock as text: "in stock" / "out_of_stock".
// Out of stock must become 0 (so the product is zeroed, not sold as available); in stock stays "unknown quantity".
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'asveli-avail-'));
require('../src/modules');
const sf = require('../src/services/supplier-feeds');

const feed = { mode: 'affiliate', prices_are_net: 0, vat_default: 23 };
const item = stock => sf.normalise(feed, { id: '46', title: 'Szafa biurowa JAN', price: '729.99', url: 'https://webep1.com/c/1/x?fid=1&pid=46', stock }).item;

test('textual availability: out of stock is 0, in stock is unknown, numbers stay numbers', () => {
  for (const s of ['out of stock', 'out_of_stock', 'Out Of Stock', 'niedostępny']) assert.equal(item(s).stock, 0, s);
  for (const s of ['in stock', 'in_stock', 'dostępny', null]) assert.equal(item(s).stock, null, String(s));
  assert.equal(item('7').stock, 7);
  assert.equal(item('0').stock, 0);
});

test('long feed descriptions are cut to the product limit (5000), not rejected', () => {
  const long = '<p>' + 'Ochrona komputera. '.repeat(2000) + '</p>';
  const it = sf.normalise(feed, { id: '1', title: 'Bitdefender Total Security', price: '658.05', url: 'https://webep1.com/c/1/x', description: long }).item;
  assert.ok(it, 'item is produced');
  assert.equal(it.description.length, 5000);
});
