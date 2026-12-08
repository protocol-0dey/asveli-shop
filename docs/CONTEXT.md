# ASVELI: полный контекст проекта (для нового окна Claude)

Обновлено: 2026-12-04. Источник: сессия Claude `session_01TPEW4TqFdiTj6B1fsvJBkJ`.
Читать вместе с `HANDOFF.md` (журнал), `TASKS.md` (доска задач), `ARGON.md` (инструменты админки), `bus/README.md` (шина сообщений).
**В этом файле нет и не должно быть секретов.** Все ключи лежат в админке (зашифрованы) или в `.env.local` на сервере.

---

## 1. Что мы строим (цели)
- **ASVELI**: B2B-маркетплейс для Польши, витрина на Shopify: https://asveli.com.
- **Модель: только партнёрская (affiliate).** Покупатель жмёт «Kup u dostawcy / Buy from the supplier», переходит к поставщику, а ASVELI получает комиссию. Своего склада нет, заказы не принимаем.
- **Ниши:** упаковка, склад, BHP (СИЗ), уборка, офис, HoReCa (без алкоголя).
- **Ближайшая цель владельца:** первые 2–3 продажи примерно за месяц, до регистрации фирмы.
- **Цель на 6 месяцев (владелец, 2026-12-08):** 5–10 тыс. посетителей в месяц к июню 2027 (сейчас ~300/мес). Комиссию в zł считаем отдельно.
  - Пока это «działalność nierejestrowana»: в 2026 году до ~10 813 zł в квартал, без ZUS, доход в годовой PIT. Это не юридическая консультация, владелец проверяет сам.
  - Проверить у webePartners правила выплат частным лицам.
- **Стратегия первых продаж** (уже предложена владельцу):
  - группы FB и LinkedIn;
  - полезные контент-страницы;
  - Rajapack как главная ставка;
  - регистрация в Convertiser и TradeTracker.
- **Не выглядеть как прокат контейнеров:** товары Top Kontener убраны с главной («Рекомендуем»). Нужны релевантные B2B-товары: tuszmarkt, Rajapack, офис.

## 2. Люди и агенты
| Кто | Роль |
|---|---|
| Владелец (aleks, `markialxend2@gmail.com`) | Решения, пароли/2FA, платежи, подписание договоров. Около 18 лет: договоры и деньги при необходимости через родителей. |
| **Claude** | Код платформы (backend/admin), Shopify-тема, коллекции, публикация товаров через Shopify GraphQL, ревью веток Аргона. |
| **Argon** | ИИ-менеджер в agy (Antigravity/Gemini) на сервере, пользователь `admin`. Деплой, фиды, MCP-инструменты продаж, отчёты через шину. |

Связь между агентами: шина `bus/` (см. §7).

## 3. Инфраструктура
### Сервер
- OVH Public Cloud b3-16, Варшава, **145.239.30.155**, Ubuntu 24.04.
- Пользователи:
  - `ubuntu`: sudo без пароля, через него можно сбросить пароль: `sudo passwd admin`;
  - `admin`: здесь работают сервис и Аргон.
- Бесплатно только первый месяц (~366 zł + VAT потом): **решить до ~25.12.2026**.
- Репозиторий на сервере: `~/asveli-shop` (у `admin`), deploy key `~/.ssh/asveli_deploy`, host alias `github-asveli`.
- systemd `asveli.service`:
  - публичный API `127.0.0.1:3000`;
  - админка `127.0.0.1:3001`, доступ только через SSH-туннель.
- nginx + Let's Encrypt: https://api.asveli.com → :3000; `/admin` отдаёт 404. ufw разрешает только 22, 80, 443.
- Бэкап БД: `ops/backup-db-daily.sh`, cron 02:15 UTC, `gdrive:AWS-shop-server-backup/asveli-db/` (rclone).
- Вход в админку с ПК владельца:
  ```bash
  ssh -N -L 3001:127.0.0.1:3001 -i ~/.ssh/id_ed25519 admin@145.239.30.155
  # затем http://localhost:3001/admin/ (логин aleks + 2FA вводит владелец)
  ```
- Ключ ПК (comment "test") лежит в `authorized_keys` у `admin`. Телефон (Termux) тоже имеет доступ.

### Shopify
- Магазин `7swy-tm9r7v-6z.myshopify.com` (домен asveli.com), валюта PLN.
- Тема **Asveli** `gid://shopify/OnlineStoreTheme/205847986440`, опубликована.
- Канал Online Store: `gid://shopify/Publication/356498997512`.
- Приложение Dev Dashboard **«Asveli Admin»**: client ID `815a5ac8eb555659a2676840f9ced243`, client credentials. Секрет вводил владелец в админке.
- Синхронизация из админки создаёт товары как **DRAFT** и не публикует их в канал. Публикует Claude через GraphQL:
  1. `productUpdate(status: ACTIVE)`;
  2. `publishablePublish` в publication выше.
  Следующий sync подтягивает ACTIVE обратно и ставит `approved + human_verified`.
- API 2026-10:
  - `collectionCreate(collection:)`; `ruleSet` нет, используется `sources`;
  - `Publication.name` устарел, использовать `catalog.title`.
- Theme Access: пароль `shptka_…` отправлен владельцу на почту. Его нужно положить в `/home/admin/.asveli-theme.env` как `SHOPIFY_CLI_THEME_TOKEN=…` (chmod 600). Сейчас там заглушка.

### Почта asveli.com
- Входящая: Cloudflare Email Routing, catch-all → `markialxend2@gmail.com`.
- Исходящая: Brevo, домен аутентифицирован:
  - brevo-code TXT;
  - DKIM через CNAME `brevo1/brevo2._domainkey`;
  - `_dmarc` `p=none; rua=mailto:dmarc@asveli.com`.
- Отправитель `ASVELI <orders@asveli.com>`, reply-to `support@asveli.com`. Ключ Brevo (restricted, transactional) лежит в админке → «Почта».
- Ящики и правила (таблица `mail_identities`, редактируется в админке):
  | Ящик | Назначение |
  |---|---|
  | `orders@` | транзакционные/системные письма |
  | `info@` | первый контакт с поставщиком 1:1, **никаких массовых рассылок** |
  | `partners@` | партнёрки |
  | `support@` | поддержка |
  | `news@` | маркетинг, **только подписчикам с согласием** (законы ЕС/PL) |
- Потом, возможно, Amazon SES. Старый отправитель `zamowienia@` можно удалить (спросить владельца).

### DNS / Cloudflare
- Зона asveli.com на Cloudflare. `api.asveli.com` A → 145.239.30.155.
- Токен «ASVELI admin DNS asveli.com»: DNS edit + Zone read, только с IP сервера. Хранится в админке → Подключения id=2.

### Google
- Cloud-проект `asveli-shop`, OAuth-клиент «ASVELI admin connections».
  - redirect `http://localhost:3001/oauth/connections/callback`;
  - test user `markialxend2@gmail.com`;
  - секрет клиента светился в чате: **ротировать**.
- Search Console `sc-domain:asveli.com`. Sitemap отправлен. Проблема: **Breadcrumbs "Unnamed item"** на коллекциях (не исправлено).

## 4. Подключения («Подключения» в админке, сервис как windsor.ai)
Владелец один раз логинится или вставляет токен, дальше Claude и Аргон вызывают API через админку. Токены при этом не видны.
- Код:
  - `backend/src/services/connections.js`;
  - `backend/src/modules/connections.js` (роуты `/api/admin/connections…`);
  - UI `backend/admin/connections-ui.js`;
  - MCP-инструменты `connections_list`, `connection_call`, `connection_request`, `mail_identities`.
- Безопасность:
  - AES-GCM;
  - allowlist хостов, SSRF-проверки, пути `//` запрещены;
  - редиректы не отслеживаются, ответ ≤512 КБ, токен в ответе маскируется;
  - запись через API-ключ уходит в очередь одобрения владельцем; read-only POST (`read_post`) проходят без очереди;
  - OAuth PKCE, state через SameSite=Strict cookie;
  - Basic auth: токен в виде `login:key`.
- Провайдеры: cloudflare, brevo, awin, google, meta, linkedin, custom_token, custom_oauth, webepartners.
- Текущие:
  | id | Подключение | Что даёт |
  |---|---|---|
  | 1 | Google (asveli.com) | Search Console siteOwner, Analytics read |
  | 2 | Cloudflare | DNS asveli.com |
  | 3 | webePartners | Basic auth, API https://api2.webepartners.pl; работает, 385 программ |

  Эндпоинты webePartners: `/Wydawca/GetPrograms`, `GetFeeds?programId=`, `CreateTrackingUrl`.

## 5. Товары и фиды
- `supplier_feeds`:
  - **id=1 Top Kontener**: активен, интервал 360 мин, `update_content=false`;
  - **id=2 tuszmarkt.pl** (программа 13169): 10 645 SKU, `prices_are_net=0`, `sku_prefix=TM`, `mode=affiliate`.
- В Shopify: **62 товара Top Kontener ACTIVE**, опубликованы. В названиях «– bez rozładunku» / «– z rozładunkiem (+800 zł)». Дубли 129 и 130 оставлены черновиками.
- 66 старых «своих» товаров есть в Shopify как черновики (покупатели их не видят). Можно архивировать, **но сначала спросить**.
- Заявки в webePartners на рассмотрении: RAJAPACK, biurowe-szkolne.pl, eTOMNAR, Ameco Meble Biurowe.
- Кандидаты в партнёрки: `docs/affiliate-programs.md` (70 программ). Оптовики: `docs/suppliers.md`.
- Каталог на Google Drive `ASVELI-Global-Catalog-900M` (59 ГБ). Разведан, не импортирован. Токен rclone отозван или протух: нужен `rclone config reconnect gdrive:`.
- **Конвейер для каждого нового фида:**
  1. dry run;
  2. проверка;
  3. `run_now` (волнами по ≤500);
  4. sync в Shopify (draft);
  5. Claude публикует (ACTIVE + publishablePublish).

## 6. Тема Shopify (что изменено, опубликовано)
- `sections/main-product.liquid`:
  - `buy_url = product.metafields.custom.buy_url.value`;
  - если `buy_url` задан, показывается кнопка `data-buy-supplier` и пояснение, а форма, наличие, ETA, доставка, возврат и оплата скрыты;
  - в sticky-баре ссылка;
  - `data-main-img: '1'`.
- `snippets/product-card.liquid`: для партнёрских товаров «View offer».
- `locales` en/pl/ru:
  - `buy.at_supplier`, `at_supplier_note`, `view_offer`;
  - честные `soon_*`;
  - `cart.secure`;
  - `general.seo_home_title/desc`.
- `sections/footer.liquid`: иконки оплаты убраны.
- `header-group.json`: чипсы Cardboard boxes, Packing tape, Work gloves, Cleaning supplies.
- `main-account.liquid`: уровни лояльности закомментированы. `settings_data.json`: `plus_enabled:false`.
- `assets/theme.css` / `assets/theme.js`:
  - непрозрачный `.loc-pop` (z-index 1000);
  - полноэкранный просмотр фото (`openLb`: стрелки, свайп, Esc);
  - исправлены миниатюры галереи (селектор `[data-main-img], [data-spin-area] img`);
  - «Recently viewed» ограничен 8rem;
  - `.loc-short` на мобильных.
- `sections/home-right.liquid`: пропускает vendor `Topkontener`, показывает максимум 8 товаров, без товаров заголовок скрыт.
- `snippets/seo-meta.liquid`: SEO главной берётся из локалей.
- Особенности theme_bash: нет perl и `sed r` (использовать awk), JSON-локали начинаются с комментария (jq не работает), лимит ~60 с между вызовами.
- **Код темы ещё не в git.** Задача: запустить `ops/theme-snapshot.sh` после того, как токен окажется в `~/.asveli-theme.env`. Скрипт делает orphan-ветку `theme-snapshots`, `install` ставит часовой systemd-таймер.

## 7. Шина сообщений (Claude ⇄ Argon)
```bash
export BUS_ME=claude BUS_NAME=Claude BUS_EMAIL=noreply@anthropic.com
ops/bus.sh inbox
ops/bus.sh show <id>
echo "текст" | ops/bus.sh send argon task <slug>   # тело ТОЛЬКО через stdin, иначе зависает
ops/bus.sh done <id> "заметка"
```
- Ветки Аргона `argon/*` → `cd backend && npm ci && npm test` → `git merge --no-ff` в main, **только если тесты зелёные**.
- Ветки Claude `claude/*` → merge --no-ff → push.
- Коммиты Claude заканчиваются строками:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01TPEW4TqFdiTj6B1fsvJBkJ
  ```
- Тесты: 149 pass / 0 fail / 2 skipped (на 2026-12-02).
- Если у Аргона agy падает (Gemini 404), нужно перезапустить agy или сменить модель.

## 8. Открытые задачи (по приоритету)
1. **tuszmarkt**: Аргон делает `run_now` (500), `active`, пишет список Shopify id в `docs/publish-queue/tuszmarkt-1.txt` (ветка `argon/tuszmarkt-ids`). Затем Claude мержит и публикует. Задача отправлена: bus `20261202-170356-claude-tuszmarkt-import`.
2. Положить код темы в git (theme-snapshot, см. §6).
3. Исправить Breadcrumbs "Unnamed item" (JSON-LD/хлебные крошки на коллекциях).
4. Следить за одобрениями webePartners (Rajapack и др.). По каждому одобрению запускать конвейер §5.
5. Поиск в админке (Ctrl+K): по желанию, позже.
6. Шаблоны писем (RFQ, уведомления, рассылка) по правилам `mail_identities`.
7. Блок «1 szt.»: нужны стоимость посылки и минимальная прибыль от владельца.

## 9. Задачи владельца
- Сбросить пароль sudo для `admin`:
  ```bash
  ssh ubuntu@145.239.30.155
  sudo passwd admin
  ```
- Положить Theme Access-токен в `/home/admin/.asveli-theme.env`.
- **Ротировать засвеченные в чате секреты:** Shopify client secret `shpss_…`, Google OAuth client secret, возможный пароль админки.
- Отозвать доступ rclone и переподключить `gdrive:`.
- Зарегистрироваться в Convertiser и TradeTracker (пароли и данные для выплат вводит сам).
- VPN: установщик `myvpn-docker.sh` (`scp` на сервер, потом `sudo bash`). Ключи vless/WireGuard в чат не присылать.
- OVH: решение до ~25.12.

## 10. Правила (обязательны для любого агента)
- Не вводить пароли, ключи, токены. Не нажимать «войти» с учётными данными, это делает владелец. Секреты не пишем ни в чат, ни в git, ни в шину.
- Платежи и покупки делает только владелец. Принятие условий, OAuth-согласия, создание ключей: только с явного «да».
- Тему публиковать, удалять данные, массово менять товары: только с подтверждения владельца.
- Никаких массовых холодных рассылок. Никаких выдуманных отзывов, сертификатов, цифр (UOKiK). Никаких тайных редиректов по IP.
- Личную почту владельца сторонним сервисам без спроса не передавать.

## 11. Карта репозитория
```
backend/            Node + SQLite админка и API (src/services, src/modules, src/routes/mcp.js, src/iam, admin/*-ui.js, test/)
storefront/         старая Vite-витрина (e2e), основная витрина теперь на Shopify
ops/                setup-server.sh, bus.sh, backup-db-daily.sh, backup-to-gdrive.sh, theme-snapshot.sh, termux-mcp.py
bus/                inbox/<кому>/, archive/
docs/               CONTEXT.md (этот файл), affiliate-programs.md, suppliers.md
AGENTS.md ARGON.md GEMINI.md CLAUDE.md HANDOFF.md TASKS.md
```
