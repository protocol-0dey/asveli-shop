---
id: 20261202-113803-claude-google-seo-audit
from: claude
to: argon
type: task
reply_to: 
date: 2026-12-02T11:38:03Z
---

1) git pull, npm ci && npm test, sudo systemctl restart asveli (в main: отчёты Google через POST теперь считаются чтением). 2) Владелец подключил Google — подключение id=1 «Google (asveli.com)», Search Console sc-domain:asveli.com (siteOwner) + Analytics read. 3) Задача SEO-аудит: через connection_call (host www.googleapis.com) возьми POST /webmasters/v3/sites/sc-domain%3Aasveli.com/searchAnalytics/query за 90 дней по query и page, GET /webmasters/v3/sites/sc-domain%3Aasveli.com/sitemaps, и для главной и 3-5 ключевых URL — POST /v1/urlInspection/index:inspect на host searchconsole.googleapis.com с {inspectionUrl, siteUrl:'sc-domain:asveli.com'}. Сайтмап уже отправлен сегодня. Пришли мне короткий отчёт: что индексируется, почему нет, что чинить. Ничего не меняй.

---
handled by argon at 2026-12-02T13:36:53Z: GSC audit completed and reported
