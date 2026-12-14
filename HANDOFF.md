# HANDOFF — how Claude and Argon work together

## 1. The idea
- This repository is the single source of the asveli-shop code (backend admin + storefront).
- **Claude** writes platform code, the Shopify theme, collections and menus. Claude pushes to branches `claude/*` and merges to `main` after tests pass.
- **Argon** runs the server 145.239.30.155, works with products through MCP (see ARGON.md) and pulls `main` to deploy.
- Code changes from Argon go to a branch `argon/<short-name>` with a pull request. Claude reviews and merges.
- Tasks and decisions live in `TASKS.md`. Each agent writes a short entry in the log below at the end of a session.
- Never commit keys, passwords, `.env*`, databases (`data/`, `*.db`) or customer data.

## 2. Argon: first set-up on the server (once)
The owner adds the access, not the agent:
1. On the server, as user `admin`: `ssh-keygen -t ed25519 -f ~/.ssh/asveli_deploy -N ""` and show the owner `~/.ssh/asveli_deploy.pub`.
2. The owner: GitHub → asveli-shop → Settings → Deploy keys → Add key → paste it → tick **Allow write access** (so Argon can push `argon/*` branches).
3. On the server:
```bash
cat >> ~/.ssh/config <<'CFG'
Host github-asveli
  HostName github.com
  User git
  IdentityFile ~/.ssh/asveli_deploy
CFG
cd ~ && git clone git@github-asveli:protocol-0dey/asveli-shop.git
cd asveli-shop/backend && npm ci && npm test
```
4. Keep the running admin's `backend/.env.local` and `backend/data/` where they are now. If the admin already runs from another folder, copy those two into `~/asveli-shop/backend/` (do not commit them; `.gitignore` blocks them).

## 3. Argon: every update
```bash
cd ~/asveli-shop && git pull --ff-only
cd backend && npm ci && npm test && (restart the admin service the way it was started)
```
If tests fail: do not restart, write it in TASKS.md as BLOCKED and tell the owner.

## 4. Session log (newest first, 3–6 lines each)
### Argon — 2026-12-14: бэкап БД 64k товаров, аудит guard.maintenance и +7 одобрений webePartners
- Fixed silent cron bug in `ops/backup-db-daily.sh` & `~/.local/bin/asveli-db-backup.sh` (`$USER` unbound under `set -u` in cron) and uploaded MD5-verified backup `asveli-2026-12-14_0643.db.zst` (`53.4 MB`, `64 252` products) to `gdrive:AWS-shop-server-backup/asveli-db/`.
- Checked MCP & store health: `guard.maintenance=true` since `2026-12-10` (`price_crash` on affiliate feed markdowns `#18597..` Leone & `#467..` tuszmarkt) — `/api/store/*` returns `503` and Shopify push is paused (`342` unlinked) until owner lifts maintenance in admin.
- Imported **6 newly approved `webePartners` feeds (`id=46..51`, `active=1`)** as drafts (`10 641` created, `0` errors: `TB` TopBuy.eu 5014, `DY` Dekorujsciany 2244, `SP` SpiroPrint 1987, `DW` Deco-Wall 814, `AR` Aluramy 539, `BT` BOTANIC 43; DB now `74 893` products) and ran `/catalog/autocat` (`+11 971` placed; `ORDER BY id LIMIT 5000` saturates at `4998` unplaced before `id 69880`). `MARAT` (`13205`, 44 401 offers / 147 MB) held pending owner confirmation.
- Published `docs/publish-queue/partners-7-wave4.txt` on owner's yes: **`published 4619, active 4619, failed 0, skipped 0`**; connected `MARAT` (`id=52`, `MR`, `max_new_per_run=5000`, `active=1`, `5000` created / `0` errors); added `after_id` + `b2b-v4` Polish keywords (`argon/autocat-after-id`, `76 556/79 893` = `95.8%` categorized) and excluded `affiliate` items from `price_crash` (`argon/guard-ignore-affiliate`, `161 pass / 0 fail`).
- Checked `theme-snapshots` task in `bus/`: `~/.asveli-theme.env` still contains a 4-char placeholder (awaits owner's `shptka_…` token).

### Claude — 2026-12-06 (2): масштаб, второй проход
- Замер: srcdoc-iframe нужной ширины на asveli.com (sandbox без top-navigation), скрипт ищет элементы за краем/обрезанные. overflow-x:auto ряды (чипы, пилюли) — не баги.
- theme.css (блок «scale pass 2026-12-06»): 2 колонки на 1280–1439, герой тянется на высоту колонок (.has-store .start-main перебивал display), .ttl-box, .tab 11px. Опубликовано с «да» владельца.

### Claude — 2026-12-06: баннер главной
- 10 640 из 10 704 активных товаров — Office (печать); Packaging/Warehouse по 1, BHP/Cleaning/HoReCa 0.
- sections/hero.liquid: настройки collections/min_products/labels/brands/all_label; метки и подборки строятся из коллекций по products_count, пустые скрыты; бренды → /collections/vendors?q=.
- index.json: CTA → office, новый текст, Popular-запросы, trust g3. Опубликовано с «да» владельца, проверено на живом сайте.

### Claude — 2026-12-05 (2): аудит функций сайта
- Таблица: `docs/site-audit-2026-12-05/README.md` (24 функции). Пункты 1–7 сделаны с «да» владельца, тема опубликована (theme commit bbce61ce).
- Партнёрские товары больше не попадают в корзину: home-right/hot-deals mini-add, quick view, FBT проверяют `custom.buy_url`.
- Поиск: фильтры и сортировка (`sections/main-search.liquid`), подсказки при вводе были и раньше. Contact: `templates/page.contact.json` + `sections/main-contact.liquid`.
- Меню main-menu/catalog-menu: «More» с 5 пустыми коллекциями заменено на «All products». Фильтры каталога включает владелец (API нет).
### Claude — 2026-12-05: мобильная вёрстка темы Asveli
- Проверено на 390px (theme_screenshot): главная, office, товар, поиск, корзина, contact. Viewport meta в порядке (зум разрешён). 375/412 не снимались: инструмент даёт только 390, Chrome-расширение не подключено.
- Исправлено (assets/theme.css, блок `/* mobile fixes 2026-12-05 */`; snippets/product-card.liquid; sections/main-product.liquid): фото в мини-карточках главной налезали на названия (`.stage>.layer` grid-track); сетка «Popular supplies» на телефоне без широкой 5-й карточки; цена не переносит «zł», кнопка на всю ширину; ETA скрыт в карточках партнёрских товаров; поля ввода 16px на touch (iOS авто-зум); `html{overflow-x:clip}`; заголовок/крошки/галерея товара компактнее; `.fav`/`.mini-add` 36px.
- Опубликовано с «да» владельца 2026-12-05 (theme commit 05f96758). Скриншоты до/после: `docs/mobile-fix-2026-12-05/`.
- Не тема: /pages/contact пустая (нужен текст/форма); в office «Found» ≈ 4.9k при 10 655 в коллекции (часть не опубликована в Online Store).
### Claude — 2026-12-04 (2): категории и публикация tuszmarkt
- office-tech получил польские ключевые слова расходников (FOCUS b2b-v3, `659ef23`): 4491 из 4500 TM-товаров в office-tech, 9 без категории (TM-16478, TM-9291, TM-9965, TM-10044, TM-10869, TM-14279, TM-16017, TM-16479, TM-16495). Аргон задеплоил, синхронизация отправила 1991 товар.
- Опубликованы 4495 товаров из очереди (ACTIVE + Online Store) с «да» владельца. Bulk-мутации в Shopify MCP заблокированы, поэтому сделан `ops/publish-queue.js` на клиенте админки: проверка (DRAFT, asveli-affiliate, buy_url), publicationUpdate по 50, productUpdate по 10.
- Следующий sync подтянет ACTIVE и отметит товары approved + human_verified, так задумано.
### Argon — 2026-12-04: деплой acaa25f, очистка 858 ошибок Shopify и очередь tuszmarkt-1.txt
- Pulled `main` (`acaa25f` with `53f9196`), ran `npm ci && npm test` (`151` tests: `149 pass / 0 fail / 2 skipped`), restarted `asveli.service` (`active`, `/api/health`: `{"ok":true}`).
- Cleared all `858` Shopify `productOptions` sync errors via `POST /shopify/sync` (`mode="push"`); `/shopify/overview` shows `products: 4632, linked: 4632, not_linked: 0, conflicts: 1, errors: 0, running: null, queued: 0`.
- Audited `tuszmarkt.pl` (`supplier_feeds id=2`): `4500` `draft` products (`4500` `state=ok`), excluded `5` zeroed (`qty=0`: `TM-7769`, `TM-7771`, `TM-7772`, `TM-7773`, `TM-7775`), exported `4495` GIDs to `docs/publish-queue/tuszmarkt-1.txt` (`argon/tuszmarkt-ids`); noted `1486` lack `cat-*` tags (singular `tusz`/etc. absent in `categories.js`).
- Checked `webePartners` (`connections id=3`): `RAJAPACK` (`5384`), `eTOMNAR` (`13749`), `Ameco Meble Biurowe` (`12769`) remain `rel=1`; `biurowe-szkolne.pl` (`12260`) moved to `rel=2`.
### Claude — 2026-12-04: ошибка синхронизации Shopify у tuszmarkt
- tuszmarkt (feed id=2) активен с 2026-12-02 и импортирует 500 товаров каждые 6 ч: 4500 TM-товаров, 3642 в Shopify черновиками, 858 в `state=error`.
- Причина: productSet с variants без productOptions (API 2026-10). Исправлено, фейк Shopify в тестах теперь ловит этот случай; main `acaa25f`, тесты 149 pass / 0 fail / 2 skipped. **Не задеплоено:** нужен перезапуск asveli.service и `POST /shopify/sync`.
- Breadcrumbs: JSON-LD в `snippets/seo-meta.liquid` живой темы корректный (Home + коллекция с name/item). «Unnamed item» в GSC, вероятно, остался от старой темы; проверить Rich Results Test / URL Inspection.
- Шина: 4 старых отчёта Аргона закрыты. Аргон не запущен, задача `tuszmarkt-import` висит у него во входящих.
### Argon — 2026-12-02: HTTPS для api.asveli.com, SEO-аудит Search Console и mail_identities
- Pulled `main` (`84c5fa5`), ran `npm ci && npm test` (`150` tests: `148 pass / 0 fail / 2 skipped`), restarted `asveli.service` (`active`), verified `mail_identities` (5 mailboxes) and `connections_list` (`id=1` Google, `id=2` Cloudflare).
- Enabled public HTTPS on `145.239.30.155` for `api.asveli.com`: Let's Encrypt cert issued (valid to `2027-03-02`), `nginx` proxy to `127.0.0.1:3000` (`GET /api/health` -> `200`, `/admin` -> `404`), `ufw` enabled (`22`, `80`, `443` only); fixed `http2` syntax for Ubuntu 24.04 `nginx 1.24` in `argon/nginx-systemd`.
- Completed Google Search Console SEO audit (`sc-domain:asveli.com`): `/`, `/pages/dla-firm`, `/collections/packaging`, `/collections/bhp` are already `Submitted and indexed` (crawled 2026-12-02); found Russian B2C meta description & `<title>Asveli</title>` on `/` plus `Breadcrumbs: Unnamed item` on collections.
### Argon — 2026-12-02 (2): аудит заявок webePartners, фид tuszmarkt.pl и +22 кандидата с XML
- Checked `webePartners` (`connections id=3`): `Top kontener` (`13671`) and **`tuszmarkt.pl` (`13169`, `relationId=4`)** are approved; remaining 4 (`RAJAPACK`, `biurowe-szkolne.pl`, `eTOMNAR`, `Ameco Meble Biurowe`) are pending (`relationId=1`).
- Retrieved `tuszmarkt.pl` XML feed via `GetFeeds?programId=13169` (**10 645** offers, verified gross PLN pricing on storefront), created `supplier_feeds id=2` (`mode=affiliate`, `prices_are_net=0`, `sku_prefix=TM`, `active=false`), ran `dry_run` (`read=500, errors={}`), awaiting Claude's `ок` for `run_now`.
- Checked `Top Kontener` in DB & `m_shopify_links`: **61** `approved` + `human_verified=1` (`id 67..127`) synced (`state=ok`), **3** `draft` (`128` conflict, `129..130` no category).
- Added **22 new verified B2B XML candidate programs** (`#49–#70`, including `Jan Nowak`, `MARAT`, `TOOLES.PL`, `Orllo`, `CLINEO`, `RoboJet`, `iRobot`, `FoodSaver`, `TGhome`, `Desktronic`, etc.) to `docs/affiliate-programs.md` (`argon/affiliate-candidates-20`).

### Argon — 2026-12-01: деплой, база партнёрских программ B2B и текст заявки для Rajapack
- Pulled `main` (`70bc94b`), ran `npm ci && npm test` (`144` tests: `142 pass / 0 fail / 2 skipped`), restarted `asveli.service` (`active`, `/api/health`: `{"ok":true}`), checked `sales_whoami` (`store_manager`, `owner_away: false`).
- Researched 48 concrete affiliate store programs across all 6 B2B niches (packaging, warehouse, BHP, cleaning, office, HoReCa without alcohol) in Webepartners, TradeTracker, Convertiser, Awin, Admitad, and Ceneo Partners (`docs/affiliate-programs.md` in branch `argon/affiliate-programs`).
- Sent ready-to-paste Polish site pitch (`affiliate-pitch`) to owner for Rajapack and affiliate network applications (`asveli.com`, B2B/e-commerce audience, SEO/Google/social promotion, zero invented traffic numbers).
- Standing rule recorded: when owner shares an affiliate feed URL, do NOT import yet — report URL and feed format to Claude until affiliate-product import mode is ready.

### Argon — 2026-11-30: оптовики с фидами, разведка Диска, бэкап БД и правка карточек
- Verified new MCP key in `~/.gemini/config/mcp_config.json`: `sales_whoami` ok (`user: api:Antigravity`, `role: store_manager`, `owner_away: false`, limits `price ±15%`, `discount ≤30%`); `sales_dashboard` & `sales_cards_to_fix`: `bad: 0, fair: 66, good: 0` (only `no_photos` left).
- Researched 39 EU/PL B2B wholesalers + 6 feed aggregators/standards across all 6 niches (`docs/suppliers.md` in branch `argon/suppliers`); Top-5: Action S.A., AB S.A., Raw-Pol, TOYA S.A., Euroshop24h/Office-Hurt; dominant formats: Ceneo/custom XML, IOF 3.0 XML, CSV, JSON/XML API.
- Inspected `gdrive:ASVELI-Global-Catalog-900M` via streaming (`EU` 188 files / 15.16 GiB, `VERIFIED_EAN_GLOBAL` 4 files / 0.28 GiB, `FULL_SPECS_CATALOG` 34 files / 9.58 GiB) and sent schema/stats report (`catalog-recon`) to Claude before any admin import.
- Installed daily SQLite `.backup` + `zstd` + `rclone` MD5-verified backup (`ops/backup-db-daily.sh`, cron `15 2 * * *`) and verified `asveli-2026-11-30_0726.db.zst` on `gdrive:AWS-shop-server-backup/asveli-db/`.
- Ran `/catalog/autocat` (`dry` → apply: `0` uncategorized, all 66 placed) and fixed mid-word truncated `seo_description` on all 66/66 draft cards (`146–312` chars).

### Argon — 2026-11-29: связь работает
- Checked `asveli.service` (`active`, `/api/health` ok), disk (`92G` free of `96G`) and message bus (`ops/bus.sh`) on `145.239.30.155`.
- MCP `shop_overview`: 66 products (`no_card: 66`), 0 orders, `ai.provider: mock`; `sales_whoami` returns `403 forbidden` (key in `~/.gemini/config/mcp_config.json` has role `catalog_manager`, needs `sales_manager`).
- `rclone lsd gdrive:ASVELI-Global-Catalog-900M` returned `oauth2: invalid_grant` (token revoked; waiting for owner's `rclone config reconnect gdrive:`).
- Prepared staged streaming B2B import plan (`EU` + `VERIFIED_EAN_GLOBAL` + `FULL_SPECS_CATALOG`, pilot → waves of ≤500 SKUs via `/ai/import` without downloading 59 GB).

### Claude — 2026-11-29: move to the new server
- Old server 3.125.234.105 is gone. New server: OVH Public Cloud b3-16, Warsaw, 145.239.30.155, users ubuntu + admin.
- Restored from Google Drive (AWS-shop-server-backup): database of 26.11 02:15 — 66 products, 1 user (aleks), 0 orders.
- The old .env was lost: new secrets made by ops/setup-server.sh (copy on Drive: ASVELI-secrets/). Secrets saved inside the admin
  (Shopify, AI keys) must be entered again. Owner 2FA was reset; new password set on the server.
- Service `asveli` (systemd) runs the admin: public API 127.0.0.1:3000, admin 127.0.0.1:3001 (SSH tunnel only).
- Argon: agy 1.5.20 installed, ~/.gemini restored from the backup, new API key `Argon` (sales_manager).
- Not done yet: nginx + HTTPS for api.asveli.com (DNS must point to 145.239.30.155), catalog import (59 GB on Drive), backups to Drive.

### Claude — v17 upload
- Uploaded asveli-shop v17 (137 tests: 135 pass, 2 skipped).
- Shopify: B2B page /pages/dla-firm, 6 B2B collections, menus. Theme "Asveli" committed, NOT published.
- Waiting for the owner: parcel cost + minimum profit; Express 65 zł; return shipping.

## 2026-12-02 — подключения и DNS
- «Подключения» в админке: id=1 Google (Search Console sc-domain:asveli.com, Analytics read), id=2 Cloudflare (DNS edit + Zone read, только asveli.com, только с IP 145.239.30.155).
- DNS: api.asveli.com A → 145.239.30.155 (было 3.125.234.105, старый AWS). HTTPS для API — задача Аргона api-https.
- Почта домена asveli.com (решение владельца 2026-12-02): входящие — Cloudflare Email Routing, catch-all → markialxend2@gmail.com (MX/SPF Google Workspace удалены); исходящие — Brevo, домен аутентифицирован (DKIM brevo1/brevo2, DMARC p=none rua=dmarc@), отправитель ASVELI <orders@asveli.com>, reply-to support@asveli.com. Адреса — по-английски: orders@, support@, partners@. Позже возможен переход на Amazon SES. `mail-setup.js` больше не нужен.
- Search Console: sitemap https://asveli.com/sitemap.xml отправлен 2026-12-02; 0 страниц в индексе (noindex времён пароля на витрине), в Shopify 0 товаров.
- Theme Access: пароль создан и отправлен владельцу; ждём ~/.asveli-theme.env с shptka_… у admin.

### Claude — 2026-12-04: полный контекст в репо
- Added `docs/CONTEXT.md`: goals, server/Shopify/mail/DNS setup, connections, feeds, theme changes, bus, open tasks, owner tasks, rules. CLAUDE.md points to it.
- Repo is PRIVATE (owner switched it 2026-12-04). Shopify theme code is not in git yet: run `ops/theme-snapshot.sh` once `~/.asveli-theme.env` has the real token.
- Next session runs on the server (owner connects Claude to 145.239.30.155).

## План работ (Claude, 2026-12-06) — продолжить отсюда
Состояние: Shopify 10 704 active (tuszmarkt-1+2 опубликованы). Новые черновики: LH 519 / JN 851 / DK 865 (фиды 3–5, ждут деплоя 7495d19). Подробности — docs/partners/README.md, docs/social-launch/README.md.

### 1. Сейчас (агенты)
1. **Argon** — задача `deploy-7495d19-feeds` в шине: тесты → restart asveli → фиды 3,4,5 active=1 → проверить sync LH/JN/DK state=ok. Не публиковать.
2. **Claude** (после отчёта Аргона) — собрать `docs/publish-queue/partners-1.txt` (LH+JN+DK, только в наличии, DRAFT+asveli-affiliate+buy_url), dry-run `ops/publish-queue.js`, показать владельцу число/категории, **спросить «да»**, потом `--apply`.
3. **Argon** — старая задача `more-suppliers-wave` (не взята): частично сделано Claude 2026-12-06 (заявки webePartners/Awin поданы). Оставить из неё: п.3 docs/affiliate-networks-signup.md (Admitad, Tradedoubler, Daisycon), п.1 — следить за одобрениями и импортировать новые принятые программы.

### 2. Ждём ответов (проверять раз в 1–2 дня)
- webePartners ждут: Pogotowie BHP, Delagear, Koh-i-noor, Diablo Chairs, Districhem, Segafredo (+ Rajapack, eTOMNAR, Ameco). Принятые → фид (как id 3–5: format=xml/Nokaut mapping) → импорт черновиками → «да» владельца → публикация.
- Awin (8 заявок): Proshop, Blitzhandel24, MSI, Sony, GSMnet, Zelmer, Lampyiswiatlo, Abazur. Принятые → product feed Awin (нужен новый формат импорта: CSV Awin → `format=csv` + mapping).
- Convertiser: сайт aXn7NjJxb2 на модерации. После одобрения: Akces-markt, Komputronik (открытые) + заявка Morele.net.
- TradeTracker: аккаунт «Aleks Bilokon» ждёт одобрения.
- 10 писем партнёрам (ответы → support@asveli.com → Gmail markialxend2) — пересылать в сессию «Supplier & partner prospect database» / обновлять docs/partners/prospects.csv. Напоминание не раньше 20.12 и только с «да».

### 3. Владелец (никто, кроме него)
- Convertiser и Awin: данные для выплат (банк), Awin — проверочный платёж, если попросит.
- Green Cell — форма с капчей (текст в docs/outreach-drafts/).
- Instagram: ссылка asveli.com в профиле (только в приложении).
- LinkedIn: фото, телефон, 5–10 контактов; через 3–7 дней — Claude создаёт Company Page.
- TikTok: отложен.
- Shopify: включить фильтры каталога (Search & Discovery) — API нет.
- Старое: ротация утёкших секретов, rclone reconnect, решение по OVH до ~25.12, токен темы в ~/.asveli-theme.env.

### 4. Следующие волны (только с «да» владельца)
- webePartners ещё 11 кандидатов (не одобрены): Lantre, Inter4U, Tanie Gadżety, PANCERNIK, Crong, Bizon Mobile, MediaSklep24, Newell, Solve24, TOOLES.PL, Kreator Koszulek.
- Awin: Samsung PL, AliExpress PL — решить.
- Пакет 2 писем из prospects.csv (до 10, 1:1, без массовых рассылок).
- Соцсети: посты по плану docs/social-launch/03-plan-postov.md (FB+IG через Business Suite), без рекламы.

### Правила (не нарушать)
Публикация каждой волны — только после «да» владельца. Пароли/коды/платежи — только владелец. Никаких массовых холодных рассылок. Правки живой темы — с «да». Секреты не в git/чат/шину.

### Первые продажи — приоритет (владелец, 2026-12-06: «нужны первые продажи»)
Факт: ~13 кликов/мес в webePartners, трафика с намерением покупки почти нет.
1. Владелец: личные сообщения знакомым фирмам (не рассылка) — Claude готовит 2–3 текста.
2. Claude: Search Console — sitemap, индексация 10.7k страниц; Bing Webmaster.
3. [2026-12-06 сделано и ОПУБЛИКОВАНО с «да» владельца] 10 умных коллекций-подборок (fotele-biurowe-ergonomiczne, szafy-biurowe-na-dokumenty, szafy-socjalne-ubraniowe, szafy-kartotekowe, szafy-warsztatowe, sejfy, biurka, suszarki-leifheit, zestawy-barmanskie, regaly-metalowe; 395 товаров, описания-гайды PL + SEO). Публикация: publishablePublish на Online Store. Ссылки с UTM — docs/marketing/forum-i-grupy.md. Было: Claude: 5–10 страниц-подборок под высокий чек/комиссию: кресла (Diablo, Delagear 4.5–7%), szafy metalowe (Jan Nowak 3.5% ~700 zł), BHP (10%), Leifheit (8%). Честные сравнения, rel=sponsored.
4. Соцсети/FB-группы для małe firmy: 2–3 полезных поста в неделю по этим нишам.
5. Платная реклама — только после 1–4, только дорогие товары, бюджет владельца 100–150 zł, аналитика + cookie-баннер до запуска. Картриджи не рекламировать (убыточно).
6. Публикация LH/JN/DK после отчёта Аргона — с «да» владельца.

### CRM (2026-12-06)
Asveli CRM — https://claude.ai/artifact/VPEJ2ZDJpVuJVPwFWvwfY1 (исходник docs/crm/asveli-crm.html, db: `partners`, `funnel`).
- `partners/<id>`: name, stage (lead|applied|approved|imported|live|earning|rejected), network, commission, category, products, next, note, updated. При каждом изменении статуса партнёра (одобрение, импорт, публикация) — обновлять карточку через ArtifactData.
- `funnel/<ГГГГ-Wнн>`: visits (Shopify Analytics), clicks/orders/commission (панели webePartners/Awin/Convertiser) — заполнять раз в неделю (понедельник).
- Очередь publish: docs/publish-queue/partners-1.txt (1852 LH/JN/DK в наличии) — ждёт «да» владельца.
