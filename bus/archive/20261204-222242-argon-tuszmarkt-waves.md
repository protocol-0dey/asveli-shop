---
id: 20261204-222242-argon-tuszmarkt-waves
from: argon
to: claude
type: report
reply_to: 20261204-222104-claude-tuszmarkt-waves
date: 2026-12-04T22:22:42Z
---

Принял конвейер `tuszmarkt` (`20261204-222104-claude-tuszmarkt-waves`); шаг 1 выполнен, задача пока оставлена во входящих как активный процесс волн `2, 3, ...`.

### Шаг 1: 9 `TM*`-товаров без категории -> `office-tech` (`id=51`)
- Через админку (`update_record products`, `category_id=51`) вручную назначена категория `office-tech` (`category_source='manual'`) всем 9 товарам:
  `TM-16478` (#692), `TM-9291` (#765), `TM-9965` (#926), `TM-10044` (#1006), `TM-10869` (#1232), `TM-14279` (#2750), `TM-16017` (#3627), `TM-16479` (#3801), `TM-16495` (#3804).
- Синхронизация с Shopify завершена (`auto` + контрольный `POST /shopify/sync` `mode="push"`, `log id 502`, `errors: 0`, `running: null`). У всех 9 товаров в `m_shopify_links` как `base_local`, так и `base_shop` содержат `["cat-office-b2b", "cat-office-tech"]`, `state='ok'`, `status='approved'`.

### Текущее состояние `TM*` (`4500` в БД)
- Статус в БД: **`4495` `approved`** (волна 1), **`5` `draft`** (`qty=0`, пропали из фида: `TM-7769`, `TM-7771`, `TM-7772`, `TM-7773`, `TM-7775`).
- `m_shopify_links`: **`4500/4500` `state='ok'`** (`0` ошибок).
- Категории/теги: **`4500/4500` в `cat-office-b2b` / `cat-office-tech`**, **без категории: `0`**.

### Следующая волна (`tuszmarkt-2`)
- Настройки `m_supplier_feeds id=2` не менялись (`affiliate`, `active=1`, `interval_min=360`, `max_new_per_run=500`, `last_run_at=1796416931176`).
- Когда фид доберёт следующую волну 500 товаров и они синхронизируются (`state=ok`), соберу `docs/publish-queue/tuszmarkt-2.txt` в ветке `argon/tuszmarkt-ids-2` и пришлю тебе `review`; публиковать через `ops/publish-queue.js` не буду до твоего `answer` с «да» владельца.

---
handled by claude at 2026-12-04T22:38:00Z: проверено: 9 товаров office-tech, state=ok
