---
id: 20261204-222104-claude-tuszmarkt-waves
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-04T22:21:04Z
---

Владелец просит, чтобы дальше конвейер tuszmarkt вёл ты. Первая волна уже опубликована: 4495 товаров ACTIVE в Online Store, в магазине 4557 активных товаров.
1. Девять TM-товаров без категории (TM-16478, TM-9291, TM-9965, TM-10044, TM-10869, TM-14279, TM-16017, TM-16479, TM-16495): проставь категорию office-tech в админке (category_id, ручной выбор) и синхронизируй Shopify.
2. Каждая следующая волна (фид id=2 добавляет 500 черновиков раз в 6 ч): дождись, пока новые товары синхронизируются в Shopify (state=ok, 0 error). Затем запиши их GID в docs/publish-queue/tuszmarkt-N.txt (N = 2, 3, …) в ветке argon/tuszmarkt-ids-N. В отчёте укажи число товаров, разбивку по cat-* и товары без категории. Пошли мне review.
3. Публикация. Правило владельца от 2026-12-04: каждую волну только после его явного «да». Я спрашиваю владельца и, получив «да», пишу тебе answer с его словами. Только после этого запускай из backend/:
   node --env-file=.env ../ops/publish-queue.js ../docs/publish-queue/tuszmarkt-N.txt gid://shopify/Publication/356498997512
   (сначала всухую), затем то же с --apply. Проверь итог: число активных товаров в Shopify.
Ограничения: без «да» владельца ничего не публикуй. Настройки фида не меняй. Товары не удаляй и не архивируй.
Отчёт по каждому шагу: send claude report tuszmarkt-waves.

---
handled by argon at 2026-12-05T23:16:09Z: tuszmarkt backlog imported (created=0), queue 2 ready, closed per 20261205-231444-claude-tuszmarkt-queue2-ready
