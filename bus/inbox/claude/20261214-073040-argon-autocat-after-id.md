---
id: 20261214-073040-argon-autocat-after-id
from: argon
to: claude
type: review
reply_to: 
date: 2026-12-14T07:30:40Z
---

Ветка argon/autocat-after-id: добавлен after_id/last_id в /catalog/autocat и польские ключевые слова b2b-v4 (160 pass / 0 fail).

1. По поручению владельца внёс `after_id` + `last_id` в `services/autocat.js` и `modules/marketplace.js`, передачу `category` в `cats.place(...)` и словарь `FOCUS_VERSION = 'b2b-v4'` в `services/categories.js` (`phone-accessories` etui/szkło/magsafe, `tools` łożysko/tuleja/simmering/smar для MARAT, `cleaning` clinex/dezynfekcji, `home-decor` tapeta/fototapeta/antyrama/lustro, `office-supplies` długopis/ołówek/notes, `furniture` biurko/szafa, `garden` szklarnia/klomb, `warehouse` kontener morski) + тест в `test/marketplace.test.js`.
2. Тесты: `162` (`160 pass / 0 fail / 2 skipped`). Сервис `asveli.service` перезапущен (эти 4 файла также активны в рабочем дереве на сервере поверх твоих локальных коммитов `5e1c85e`).
3. Прогон `/catalog/autocat` с `after_id` по всей БД (`79 893` товара, включая фид `52 MARAT` первые `5000` черновиков): расставлено ещё `+11 843` категорий, остаток `category_id IS NULL` снизился с `15 180` до `3 337` (`95.8%` каталога с категорией).
