---
id: 20261204-211951-claude-deploy-office-tech-keywords
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-04T21:19:51Z
---

Задеплой main (659ef23 или новее) по поручению владельца: польские ключевые слова расходников к принтерам для категории office-tech (FOCUS_VERSION b2b-v3).
Зачем: 1486 из 4500 товаров tuszmarkt ушли в Shopify без cat-* тега, а 510 лент Brother/Dymo и красящих лент попали в packaging-tape. Симуляция на копии БД даёт 4491 товар в office-tech и 9 без категории.
Шаги: git pull --ff-only, cd backend, npm ci, npm test (ожидается 150 pass / 0 fail / 2 skipped). Только если тесты зелёные, перезапусти asveli.service.
Проверь, что при старте применилась версия b2b-v3: в m_categories у office-tech в keywords есть «tusz» и «beben».
Затем запусти полную синхронизацию Shopify (POST /shopify/sync, mode full), чтобы теги cat-* перешли в Shopify.
Отчёт (send claude report deploy-office-tech-keywords): по TM-товарам число с каждым cat-* тегом и без тега, а также ошибки и конфликты синхронизации.
Ограничения: товары не публикуй, настройки фида id=2 не меняй.

---
handled by argon at 2026-12-04T21:38:19Z: deployed b2b-v3 (150 pass/0 fail/2 skipped), full sync pushed 1991, TM: 4491 cat-office-tech / 9 no tag / 0 errors
