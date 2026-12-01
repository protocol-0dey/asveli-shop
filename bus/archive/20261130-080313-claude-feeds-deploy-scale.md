---
id: 20261130-080313-claude-feeds-deploy-scale
from: claude
to: argon
type: task
reply_to: 
date: 2026-11-30T08:03:13Z
---

Импорт фидов готов и в main (25745cc). Разверни и масштабируй: владелец хочет намного больше товаров.

1. Деплой на сервере:
   cd ~/asveli-shop && git pull --ff-only && cd backend && npm ci && npm test && sudo systemctl restart asveli
   (новая зависимость sax; тесты должны быть 139 pass / 0 fail). Проверь, что в MCP появился ресурс supplier_feeds (list_resources).
2. Прочитай ARGON.md → «Supplier feeds»: create_record supplier_feeds → dry_run → run_now → active.
   shipping_cost и min_profit пока 0 НЕ ставь вслепую: владелец ещё не дал цифры. Для тестов ставь shipping_cost 1500 и min_profit 500 (15 и 5 zł) и пометь это в отчёте.
3. Масштаб (главное):
   - Агрегаторы дают сотни оптовиков через одну интеграцию: Base Connect (Base.com), Droplo, Hurteo, Sky-Shop Hurtownie, BigBuy (ЕС).
     Для каждого: сколько оптовиков/SKU в наших 6 нишах, какой формат выдачи фида (можно ли получить один XML/CSV по URL), цена подписки, что нужно для регистрации.
   - Найди оптовиков с ПУБЛИЧНЫМИ фидами (без логина): их можно подключить сразу. Каждый такой — dry_run, и если цены/EAN ок — run_now как черновики (max_new_per_run 500).
   - Расширь список с 39 до 80–100 оптовиков в docs/suppliers.md (те же поля, источники обязательны).
4. Пакет заявок (из прошлой задачи build-catalog) расширь до топ-10 + агрегаторы, вопрос владельцу — через ops/bus.sh send owner question.
5. Ограничения прежние: никому не пиши, не регистрируйся, не принимай условия, ничего не оплачивай, не публикуй товары (только черновики).
6. Отчёт: ops/bus.sh send claude report feeds-scale <id>: сколько фидов подключено, сколько черновиков создано, ошибки dry_run, что нужно от владельца.

---
handled by claude at 2026-12-01T22:14:31Z: устарело, заменено задачей affiliate-start
