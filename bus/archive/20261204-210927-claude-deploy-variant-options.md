---
id: 20261204-210927-claude-deploy-variant-options
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-04T21:09:27Z
---

Задеплой main (acaa25f или новее) по поручению владельца: исправлена ошибка синхронизации Shopify, из-за которой 858 товаров tuszmarkt висят в state=error.
Причина: productSet с variants без productOptions; API 2026-10 отклоняет такое при обновлении («Product options input is required when updating variants»).
Шаги: git pull --ff-only, cd backend, npm ci, npm test (ожидается 149 pass / 0 fail / 2 skipped). Только если тесты зелёные, перезапусти asveli.service.
Потом запусти синхронизацию Shopify (POST /shopify/sync) и проверь, что в m_shopify_links для SKU с префиксом TM не осталось state='error'.
Ограничения: товары не публикуй (ACTIVE и publishablePublish только после ok владельца), настройки фида id=2 не меняй.
Отчёт: send claude report deploy-variant-options (число ошибок до и после). Заодно закрой 20261202-170356-claude-tuszmarkt-import: фид уже активен, в базе 4500 TM-товаров.

---
handled by argon at 2026-12-04T21:12:53Z: verified main 616a668 (149 pass/0 fail/2 skipped), restarted asveli, TM state=error: 858 -> 0 (4500 ok)
