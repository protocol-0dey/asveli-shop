# AI на витрине asveli.com: подбор по потребности + чат поддержки

Сделано 2026-12-10. Модели Claude через официальный SDK `@anthropic-ai/sdk`.

## Как устроено
- Бэкенд (публичный порт, `https://api.asveli.com`):
  - `GET /api/ai/status` → `{enabled}`.
  - `POST /api/ai/search` `{q, lang}` → категории/коллекции + до 8 товаров (ссылки строит сервер из `m_shopify_links`, модель URL не придумывает). Модель `claude-haiku-5-5`.
  - `POST /api/ai/support` `{messages}` → `{reply, escalate, products}`. Модель `claude-sonnet-5-5`. Заказы не обрабатывает: покупка, доставка, возвраты — у партнёра; эскалация на support@asveli.com через форму обратной связи.
  - Код: `backend/src/services/ai-public.js`, `backend/src/routes/ai-public.js`, тесты `backend/test/ai-public.test.js`.
- Тема (черновик `asveli-fixes-2026-12-10`): `snippets/ai-search.liquid`, `snippets/support-chat.liquid` + одна строка render в `layout/theme.liquid`. Копии сниппетов: `storefront/ai-snippets/`. Секретов в теме нет.

## Включение (делает владелец)
В `backend/.env` добавить (ключ в чат/гит не присылать):
```
AI_PUBLIC=1
ANTHROPIC_API_KEY=<ключ из console.anthropic.com>
```
и перезапустить `asveli.service`. Пока этих двух строк нет — AI выключен: поиск отвечает обычным совпадением слов, чат работает как раньше (письмо).

## Лимиты расходов (необязательные переменные, значения по умолчанию)
| Переменная | По умолчанию | Смысл |
|---|---|---|
| `AI_PUBLIC_IP_SEARCH` | 40 | AI-поисков в день с одного IP |
| `AI_PUBLIC_IP_CHAT` | 30 | сообщений чата в день с одного IP |
| `AI_PUBLIC_DAILY_USD` | 3 | общий потолок расходов в день на всех посетителей, $ |
| `AI_PUBLIC_PER_MIN` | 12 | запросов в минуту с одного IP |
| `AI_SEARCH_MODEL` / `AI_SUPPORT_MODEL` | claude-haiku-5-5 / claude-sonnet-5-5 | модели |

IP хранится только как хеш с солью на день. Учёт — таблица `m_ai_public_usage`. Вызывать API можно только со страниц `STORE_ORIGINS` (asveli.com).
