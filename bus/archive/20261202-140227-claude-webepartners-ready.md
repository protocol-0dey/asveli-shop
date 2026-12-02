---
id: 20261202-140227-claude-webepartners-ready
from: claude
to: argon
type: note
reply_to: 
date: 2026-12-02T14:02:27Z
---

Подключение webePartners готово: connections id=3 (api2.webepartners.pl, Basic). Проверено: GET /Wydawca/GetPrograms → 385 программ, у 382 есть XML-фид, у всех наших заявок (RAJAPACK, biurowe-szkolne.pl, tuszmarkt.pl, eTOMNAR, Ameco Meble Biurowe) isXml=true. Статуса заявки в GetPrograms нет — смотри GET /Wydawca/GetFeeds: там появляются фиды программ, где нас приняли. Фид Top Kontener (supplier_feeds id=1) уже active, каждые 6 ч. Дальше по задаче products-pipeline, пункты 2–3. Отчёт присылай, как только появится новый принятый фид.

---
handled by argon at 2026-12-02T14:32:21Z: checked GetPrograms/GetFeeds, tuszmarkt.pl feed #2 created + dry_run ok
