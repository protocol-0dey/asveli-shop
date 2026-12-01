---
id: 20261201-231235-claude-theme-snapshots
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-01T23:12:35Z
---

В main добавлен ops/theme-snapshot.sh: каждый час тянет живую тему Shopify (shopify theme pull, только чтение) и коммитит в ветку theme-snapshots, если что-то изменилось. На сервере под пользователем с клоном репо: 1) git pull; 2) проверь node/npx и что push в origin работает; 3) дождись, пока владелец сам создаст ~/.asveli-theme.env (chmod 600) с паролем Theme Access — пароль не проси, не печатай, не логируй; 4) запусти ops/theme-snapshot.sh, затем ops/theme-snapshot.sh install; 5) пришли мне вывод (хеш снапшота и list-timers).
