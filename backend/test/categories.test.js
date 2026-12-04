'use strict';
// Title keywords file feed products into the right shop node (no server: place() on a fresh seeded tree).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'asveli-cats-'));
require('../src/modules');                        // creates the schema and seeds the category tree (+ launch focus)
const cats = require('../src/services/categories');

test('Polish printer supplies (tuszmarkt feed) land in office equipment, label-printer tapes too; mascara does not', () => {
  const t = cats.tree(), slug = title => { const id = cats.place({ title, category: 'Inne' }); return id ? t.byId.get(id).slug : null; };
  const cases = [
    ['Tusz Zgodny z HP 27 (C8727A) Zamiennik czarny - 19ml - do HP DESKJET 3550', 'office-tech'],
    ['Bęben Kyocera (302KV93017) Oryginalny czarny do KYOCERA FS-C 2026', 'office-tech'],
    ['HP 713 3ED58A głowica CMYK oryginalna', 'office-tech'],
    ['Taśma do Brother TZe-FA231 12mm 3m biała wprasowanka', 'office-tech'],
    ['Oryginalna taśma barwiąca OKI 09002303 Czarna', 'office-tech'],
    ['Etykiety Brother DK-11201 czarny nadruk na białym tle, 29mm x 90mm', 'office-tech'],
    ['Pojemnik konserwujący Epson C13T04D000', 'office-tech'],
    ['Toner Oki (09006256) Oryginalny czarny do OKI MC 554DN', 'office-tech'],
    ['Taśma pakowa brązowa 48mm x 66m', 'packaging-tape'],
    ['Tusz do rzęs wydłużający czarny 10ml', 'beauty']
  ];
  for (const [title, want] of cases) assert.equal(slug(title), want, title);
});
