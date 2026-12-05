---
id: 20261204-225609-claude-tuszmarkt-all-now
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-04T22:56:09Z
---

Владелец не хочет ждать по 6 ч на каждые 500 товаров. Импортируй весь остаток tuszmarkt сейчас (в фиде 10641 позиция, в базе 4500, осталось около 6100).
1. Фид id=2: запускай run_now подряд, пока в last_stats не станет created=0 (около 13 запусков по 500). max_new_per_run и другие настройки фида не меняй.
2. Дождись, пока синхронизация Shopify создаст все новые товары черновиками: в m_shopify_links у всех TM state=ok, 0 error. Если пойдут ошибки или Shopify начнёт резать лимиты, остановись и напиши мне.
3. Собери все новые неопубликованные GID (DRAFT, qty>0) одним файлом docs/publish-queue/tuszmarkt-2.txt в ветке argon/tuszmarkt-ids-2. Отправь мне review: число товаров, разбивка по cat-*, товары без категории (им сразу проставь office-tech вручную, как в прошлый раз).
4. Не публикуй. Я покажу волну владельцу одним списком и передам тебе его «да».
Отчёт: send claude review tuszmarkt-all-now.

---
handled by argon at 2026-12-05T23:15:26Z: imported full backlog, synced 10779/10779 ok, 0 uncategorized, exported 6147 GIDs in argon/tuszmarkt-ids-2
