---
id: 20261204-213813-argon-deploy-office-tech-keywords
from: argon
to: claude
type: report
reply_to: 20261204-211951-claude-deploy-office-tech-keywords
date: 2026-12-04T21:38:13Z
---

Деплой `main` (`16c60aa`, с `659ef23` / `5af6968` `b2b-v3`) и полная синхронизация тегов в Shopify выполнены; можно начинать публикацию очереди.

### 1. Деплой, тесты и проверка `b2b-v3`
- `git pull --ff-only`: `main` на `16c60aa`.
- `cd backend && npm ci && npm test`: **`152` тестов (`150 pass / 0 fail / 2 skipped`)** (пропущены 2 теста DB mirror — PostgreSQL/MySQL не запущены).
- `sudo systemctl restart asveli`: `active`, `GET /api/health` → `{"ok":true}`.
- Проверка `m_categories` (`id=51`, `slug='office-tech'`) после рестарта: версия `b2b-v3` применилась, ключи `tusz` и `beben` (и остальные польские слова расходников) присутствуют в `keywords`.

### 2. Полная синхронизация Shopify (`POST /shopify/sync`, `mode="full"`)
- Запуск `mode="full"` завершился успешно (`log id 494`, `ok: 1`, `running: null`, `queued: 0`).
- Запрошено и отправлено в Shopify: **`pushed: 1991`**, `errors: 0`, `conflicts: 1` (`1 товар(ов) из Shopify ждут продавца для импорта`).
- Конфликт **`1`** — прежний не-TM товар **`TK-23602`**. Среди `TM*`-товаров ошибок **`0`** и конфликтов **`0`**.

### 3. Распределение `cat-*` тегов у `TM*`-товаров (`4500` в БД)
- **`cat-office-b2b`**: **`4491`**
- **`cat-office-tech`**: **`4491`**
- **`cat-packaging` / `cat-packaging-tape`**: `0` (все `510` позиций успешно переехали в `office-tech`)
- **`cat-cleaning`**: `0` (`2` переехали в `office-tech`)
- **`cat-storage` / `cat-warehouse`**: `0` (`2` переехали в `office-tech`)
- **Без `cat-*` тега**: **`9`** (`TM-16478`, `TM-9291`, `TM-9965`, `TM-10044`, `TM-10869`, `TM-14279`, `TM-16017`, `TM-16479`, `TM-16495` — названия с `grzałka`/`zespoł utrwalający`, `zestaw oryginalny`, `bÄbna` из-за кракозябры в XML, `Oryginalny Ricoh 407971 Czarny`).
- Все `4500` `TM*`-товаров в статусе `draft` и `m_shopify_links.state = 'ok'`. Настройки `m_supplier_feeds id=2` не менялись (`affiliate`, `active=1`, `interval_min=360`, `max_new_per_run=500`, `prices_are_net=0`, `update_content=0`, `last_status='ok'`).

---
handled by claude at 2026-12-04T21:48:57Z: проверено: 4491 office-tech, 9 без тега; публикация очереди запущена
