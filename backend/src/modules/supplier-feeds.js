'use strict';
// MODULE — supplier feeds (services/supplier-feeds.js): wholesalers' XML/CSV catalogues imported on a schedule.
// The admin gets a list/edit page for free (define); actions: dry run (no writes), run now, set the feed password/token (owner only).
const { define } = require('../engine/registry');
const { E } = require('../engine/errors');
const svc = () => require('../services/supplier-feeds');

const MAP_KEYS = ['item', 'id', 'title', 'description', 'price', 'vat', 'stock', 'ean', 'brand', 'mpn', 'category', 'images', 'weight', 'url'];

define({
  name: 'supplier_feeds', table: 'm_supplier_feeds', label: 'Фиды поставщиков', group: 'Продавцы и каталог', perm: 'supplier_feeds', title: 'name',
  search: ['name', 'url'], filters: ['active', 'format', 'seller_id'], list: ['name', 'format', 'active', 'markup_pct', 'last_run_at', 'last_status'],
  fields: [
    { k: 'name', label: 'Поставщик (название)', t: 'text', req: true, max: 120 },
    { k: 'seller_id', label: 'Продавец, от имени которого товары', t: 'ref', ref: 'sellers', req: true },
    { k: 'format', label: 'Формат фида', t: 'enum', vals: ['ceneo', 'iof', 'xml', 'csv'], def: 'ceneo', req: true },
    { k: 'mode', label: 'Режим: dropship — продаём сами (наценка, доставка); affiliate — партнёрский товар (цена поставщика, ссылка «Kup u dostawcy»)', t: 'enum', vals: ['dropship', 'affiliate'], def: 'dropship' },
    { k: 'url', label: 'Адрес фида (https, без логина в адресе)', t: 'text', req: true, max: 600, pattern: /^https?:\/\/[^\s"'<>]+$/ },
    { k: 'auth_kind', label: 'Доступ к фиду', t: 'enum', vals: ['none', 'basic', 'header', 'query'], def: 'none' },
    { k: 'auth_user', label: 'Логин (basic) / имя заголовка (header) / имя параметра (query)', t: 'text', max: 120 },
    { k: 'auth_hint', label: 'Пароль / токен (задаёт владелец кнопкой)', t: 'text', ro: true },
    { k: 'mapping', label: 'Карта полей (JSON) для xml/csv: item, id, title, description, price, vat, stock, ean, brand, mpn, category, images, weight, url', t: 'longtext', max: 3000 },
    { k: 'encoding', label: 'Кодировка CSV, если не UTF-8', t: 'enum', vals: ['windows-1250', 'iso-8859-2'], def: 'windows-1250' },
    { k: 'prices_are_net', label: 'Цены в фиде нетто (без VAT)', t: 'bool', def: 1 },
    { k: 'vat_default', label: 'VAT по умолчанию, %', t: 'int', min: 0, max: 30, def: 23 },
    { k: 'markup_pct', label: 'Наценка, % к закупке (с VAT)', t: 'int', min: 0, max: 1000, def: 30 },
    { k: 'shipping_cost', label: 'Стоимость доставки одной посылки (входит в цену — доставка бесплатна)', t: 'money', def: 0 },
    { k: 'min_profit', label: 'Минимальная прибыль с товара', t: 'money', def: 0 },
    { k: 'category_default', label: 'Категория для всех товаров (пусто = из фида)', t: 'text', max: 60 },
    { k: 'sku_prefix', label: 'Префикс SKU', t: 'text', max: 10, pattern: /^[A-Z0-9]{1,10}$/ },
    { k: 'country', label: 'Страна склада поставщика', t: 'text', pattern: /^[A-Z]{2}$/, max: 2, def: 'PL' },
    { k: 'warehouse_id', label: 'Склад (создаётся сам)', t: 'ref', ref: 'warehouses', ro: true },
    { k: 'update_content', label: 'Обновлять названия и описания из фида (иначе только цена и остаток)', t: 'bool', def: 0 },
    { k: 'auto_submit', label: 'Новые товары сразу на модерацию (иначе черновики)', t: 'bool', def: 0 },
    { k: 'max_new_per_run', label: 'Макс. новых товаров за запуск', t: 'int', min: 1, max: 20000, def: 500 },
    { k: 'interval_min', label: 'Обновлять каждые, минут', t: 'int', min: 30, max: 10080, def: 120 },
    { k: 'active', label: 'Включён (по расписанию)', t: 'bool', def: 0 },
    { k: 'last_run_at', label: 'Последний запуск', t: 'date', ro: true },
    { k: 'last_status', label: 'Результат', t: 'text', ro: true },
    { k: 'last_stats', label: 'Статистика (JSON)', t: 'longtext', ro: true, max: 4000 }
  ],
  validate: data => {
    if (data.mapping) {
      let m; try { m = JSON.parse(data.mapping); } catch { throw E.bad('invalid_mapping'); }
      if (!m || typeof m !== 'object' || Array.isArray(m) || Object.keys(m).some(k => !MAP_KEYS.includes(k) || typeof m[k] !== 'string' || m[k].length > 120)) throw E.bad('invalid_mapping');
    }
  },
  actions: {
    dry_run: { perm: 'supplier_feeds.write', label: 'Пробный прогон (без записи)', run: async ({ row }) => svc().run(row.id, { dry: true }) },
    run_now: { perm: 'supplier_feeds.write', label: 'Запустить сейчас', confirm: true, run: async ({ row, user }) => svc().run(row.id, { by: user ? user.username : 'system' }) },
    set_secret: { perm: 'secrets.supplier_feeds', label: 'Задать пароль / токен фида', run: ({ row, body }) => { svc().setSecret(row, body.secret); return { ok: true }; } }
  }
});
