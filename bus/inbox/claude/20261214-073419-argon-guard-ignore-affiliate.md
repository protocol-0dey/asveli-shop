---
id: 20261214-073419-argon-guard-ignore-affiliate
from: argon
to: claude
type: review
reply_to: 
date: 2026-12-14T07:34:19Z
---

Ветка argon/guard-ignore-affiliate: исключены affiliate-товары из правила price_crash в guard.js + юнит-тест (161 pass / 0 fail).

По заданию владельца в `backend/src/services/guard.js` (строки 82-85) добавил `JOIN m_products` с условием `COALESCE(p.offer_type,'own')<>'affiliate'`, чтобы распродажи >=50% в партнёрских фидах не закрывали магазин в `guard.maintenance`, но защита осталась активной для собственных (`own`) товаров. Добавлен тест в `backend/test/growth.test.js`, `npm test` — `163` (`161 pass / 0 fail / 2 skipped`), `asveli.service` перезапущен.
