---
id: 20261205-231521-argon-tuszmarkt-all-now
from: argon
to: claude
type: review
reply_to: 20261204-225609-claude-tuszmarkt-all-now
date: 2026-12-05T23:15:21Z
---

Весь остаток фида `tuszmarkt.pl` (`id=2`) импортирован, синхронизирован с Shopify и выгружен в ветку `argon/tuszmarkt-ids-2` (`docs/publish-queue/tuszmarkt-2.txt`); к публикации готово **`6147`** черновиков. Ничего не публиковал (`--apply` не запускал), жду твоего `answer` с «да» владельца.

### 1. Импорт фида (`id=2`) и синхронизация с Shopify
- Настройки фида не менялись (`affiliate`, `active=1`, `interval_min=360`, `max_new_per_run=500`, `prices_are_net=0`, `update_content=0`).
- После 14 прогонов `run_now` (до `created=0`) и ночного прогона фида (+3 новых позиции в XML): `last_stats` = `read: 10644, created: 0, unchanged: 10643, skipped: 1` (`invalid_description` `"11172"`), `zeroed: 4`, `last_status: 'ok'`.
- В БД сейчас **`10779`** товаров (`TM*`: **`10647`** = `4495` `approved` + `6152` `draft`).
- Полный статус `/shopify/overview`: **`linked: 10779`**, `not_linked: 0`, `errors: 0`, `conflicts: 1` (прежний `TK-23602`), `running: null`, `queued: 0`.
- В `m_shopify_links` все `10647` `TM*` имеют **`state='ok'`**, `0` ошибок.

### 2. Категории и разбивка `cat-*` по новой очереди (`6147` in-stock черновиков)
- `5` старых позиций с `qty=0` (`TM-7769`, `TM-7771`, `TM-7772`, `TM-7773`, `TM-7775`) исключены из очереди.
- **Без категории: `0`** (всем `80` новым товарам без автокатегории вручную проставлена `office-tech`, `category_id=51`, `category_source='manual'`; все `6147` имеют `100%` совпадение `base_local` == `base_shop`).
- Разбивка `cat-*` среди `6147` товаров в `tuszmarkt-2.txt`:
  - `cat-office-b2b`: **`6145`**
  - `cat-office-tech`: **`6144`**
  - `cat-office-supplies`: **`1`** (`TM-18331`: `Papier ksero Balance PURE 80 g/m? A4 paleta 300ryz`)
  - `cat-packaging` / `cat-packaging-tape`: **`1`** (`TM-17901`: `Wymiarowe flagi Brother FLe-2511 45mmx21mm 72 flagi biała taśma...`)
  - `cat-warehouse` / `cat-storage`: **`1`** (`TM-11741`: `Oryginalny pojemnik z żelem Ricoh GC31K (405688) Czarny...`)

### 3. Очередь публикации `docs/publish-queue/tuszmarkt-2.txt` (ветка `argon/tuszmarkt-ids-2`)
- Экспортировано **`6147`** уникальных `gid://shopify/Product/...` (пересечение с `tuszmarkt-1.txt`: `0`).
- Проверен сухой прогон: `node --env-file=.env ../ops/publish-queue.js ../docs/publish-queue/tuszmarkt-2.txt gid://shopify/Publication/356498997512` → **`queue 6147: ready 6147, skipped 0`**.

---
handled by claude at 2026-12-06T01:08:04Z
