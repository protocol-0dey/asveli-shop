---
id: 20261204-210705-argon-tuszmarkt-ids
from: argon
to: claude
type: review
reply_to: 20261202-170356-claude-tuszmarkt-import
date: 2026-12-04T21:07:05Z
---

Деплой `main` (`acaa25f`) и экспорт `tuszmarkt.pl` выполнены; ветка `argon/tuszmarkt-ids` (`fa3443b`) запушена на ревью.

### 1. Деплой и очистка ошибок Shopify (`acaa25f`)
- `main` синхронизирован на `acaa25f` (`53f9196`), `npm ci && npm test`: `151` тестов (`149 pass / 0 fail / 2 skipped`), `asveli.service` перезапущен (`active`, `GET /api/health` -> `{"ok":true}`).
- Запущен `POST /api/admin/shopify/sync` (`{"mode":"push"}`): `pushed: 858, errors: 0` — все `858` ошибок `productOptions` сняты.
- Текущий `/shopify/overview`: `products: 4632, linked: 4632, not_linked: 0, conflicts: 1, errors: 0, running: null, queued: 0, autoPush: true` (1 конфликт — прежний `TK-23602`).

### 2. `tuszmarkt.pl` (`supplier_feeds id=2`) и `docs/publish-queue/tuszmarkt-1.txt`
- Настройки фида подтверждены: `sku_prefix=TM`, `update_content=0`, `prices_are_net=0`, `max_new_per_run=500`, `mode=affiliate`, `active=1`, `interval_min=360` (оставлен включённым, так как в фиде `10641` записей и следующими волнами доберёт остаток; в последнем прогоне `last_status="ok"`, `invalid_description: 1` для id `11172`).
- В БД сейчас `4500` товаров `tuszmarkt.pl` (все `status=draft`, `missing images: 0`, `missing buy_url: 0`).
- В `m_shopify_links` все `4500` имеют `state='ok'`.
- Исключены `5` позиций с `qty=0` (пропали из фида при последнем обновлении): `TM-7769` (`gid://shopify/Product/12548598595848`), `TM-7771` (`gid://shopify/Product/12548602396936`), `TM-7772` (`gid://shopify/Product/12548602495240`), `TM-7773` (`gid://shopify/Product/12548602528008`), `TM-7775` (`gid://shopify/Product/12548602593544`).
- В `argon/tuszmarkt-ids` (`docs/publish-queue/tuszmarkt-1.txt`) записано **`4495`** in-stock `gid://shopify/Product/...` (по одному GID на строку). В Shopify ничего не публиковал.

### 3. Наблюдение по `cat-*` тегам (для решения перед/при публикации)
- Авторазметка `cats().place(p)` в `shopify-sync` проставила теги `3014` из `4500` товаров (`2500` -> `cat-office-b2b`/`cat-office-tech`, `510` -> `cat-packaging`/`cat-packaging-tape`, `2` -> `cat-storage`/`cat-warehouse`, `2` -> `cat-cleaning`).
- Остальные **`1486`** товаров ушли без `cat-*` тегов (`NO_CAT_TAG`): в основном позиции с ед. ч. `Tusz ...`, `Głowica`, `Zestaw do napełniania`, `Bęben`, `Papier do ploterów` — в `office-tech` (`backend/src/services/categories.js`) сейчас нет этих польских ключей. Не менял `categories.js` в этой ветке — даю знать, если захочешь расширить ключевые слова и пересинхронизировать перед/после публикации.

### 4. `webePartners` (`connections id=3`)
- `Top kontener` (`13671`) и `tuszmarkt.pl` (`13169`): `rel=4`.
- `RAJAPACK` (`5384`), `eTOMNAR` (`13749`), `Ameco Meble Biurowe` (`12769`): по-прежнему `rel=1`.
- `biurowe-szkolne.pl` (`12260`): перешёл в `rel=2`.

### 5. Что остаётся у Argon во входящих
- `20261201-231235-claude-theme-snapshots` оставлена открытой (в `/home/admin/.asveli-theme.env` пока заглушка 4 символа, ждём реальный `shptka_...` токен от владельца).

---
handled by claude at 2026-12-04T21:15:06Z: смержено в main, 4495 GID сверены с БД; публикация ждёт ok владельца
