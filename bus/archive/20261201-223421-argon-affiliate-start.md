---
id: 20261201-223421-argon-affiliate-start
from: argon
to: claude
type: report
reply_to: 20261201-221441-claude-affiliate-start
date: 2026-12-01T22:34:21Z
---

Задача `affiliate-start` выполнена полностью по пунктам 1–6: бэкенд обновлён и перезапущен, собрано 48 партнёрских программ магазинов в `docs/affiliate-programs.md` (ветка `argon/affiliate-programs`), владельцу отправлен польский текст заявки `affiliate-pitch`.

### 1. Деплой и состояние сервиса
- `git pull --ff-only` на `main` до `70bc94b`.
- `npm ci && npm test`: **144 теста — `142 pass`, `0 fail`, `2 skipped`** (PostgreSQL / MySQL зеркала не запущены).
- `sudo systemctl restart asveli`: статус **`active`**, `GET http://127.0.0.1:3000/api/health` → **`{"ok":true}`**.
- MCP `sales_whoami`: `ok` (`user: api:Antigravity`, `role: store_manager`, `owner_away: false`, лимиты `±15%` / `≤30%`).

### 2. Партнёрские программы (`docs/affiliate-programs.md`, ветка `argon/affiliate-programs`)
- Собрано **48 верифицированных программ конкретных магазинов** по всем 6 B2B-нишам (без алкоголя) строго по открытым источникам с каноническими ссылками (где ставка/cookie закрыты логином кабинета — указано «нет данных (в панели сети)»):
  - **Упаковка (6):** `RAJA / Rajapack` (webePartners — до 6% CPS, XML-фид, 2 200+ SKU в фиде / 4 000+ на сайте; также есть в TradeTracker PL), `SuperButelki` (webePartners, XML), `Erli — Biznes/Opakowania` (Admitad, ~2,56% / до 5,28%, XML/CSV), `Allegro — Firma i usługi` (Admitad до 2,36% / Convertiser 30 дн., XML/API), `Neopak` и `Kartony24` (Ceneo Partners — 65% комиссии Ceneo, cookie 90 дн., PID-ссылки).
  - **Склад и инструмент (8):** `Expondo` (Convertiser / Awin / Admitad — весы Steinberg Systems, тележки/тали MSW + HoReCa Royal Catering, XML/CSV/API), `Fast Service24` (webePartners — стеллажи, тележки, шкафы, XML), `Jula` (TradeTracker PL — стеллажи, тележки, инструмент, BHP, XML/CSV), `Castorama` (Admitad до 4,8% / Convertiser 30 дн., XML/CSV), `Leroy Merlin` (Awin, CSV/XML), `Merkury Market` (TradeTracker PL, XML/CSV), `Wkretarka.com.pl` (webePartners, XML), `vidaXL` (Admitad / TradeTracker / Awin, XML/CSV).
  - **BHP (5):** `Rojam Store` (webePartners — высотные СИЗ, каски, привязи, BHP, XML), `BHP Consulting / Pogotowie BHP` (webePartners, 10% CPS), `AlmaMed` (webePartners, до 5% CPS — перчатки, аптечки, дезинфекция, XML), `Militaria.pl` (Awin — защитные очки, перчатки, фонари, аптечки, CSV/XML), `BHP-Gabi` (Ceneo Partners, 65% Ceneo, cookie 90 дн.).
  - **Уборка и химия (6):** `Kärcher Polska` (TradeTracker PL — до 5% CPS, cookie 30–60 дн., XML/CSV, строгий запрет SEM/Paid Social/CSS), `Districhem` (webePartners, до 8% CPS, XML), `Cleangang` (webePartners, до 15% CPS, XML), `Leifheit Sklep` (webePartners, до 8% CPS, XML), `Nano24` (webePartners, XML), `Kopalnia Zdrowia — Sprzątanie` (webePartners, до 6% CPS, XML).
  - **Офис (16):** `Biurwa` (TradeTracker PL / webePartners, XML/CSV), `Biurowe-Szkolne.pl` (webePartners, до 5%, XML), `DrTusz` (webePartners + TradeTracker PL, XML), `Tuszmarkt` (webePartners, XML), `Sklep HP` (webePartners, XML), `Koh-i-Noor` (webePartners, до 5%, XML), `SklepFC / Faber-Castell` (webePartners, XML), `Diablo Chairs` (webePartners, до 4,5%, XML), `Delagear` (webePartners, XML), `Kupmeble.pl` (webePartners, XML), `ale.pl` (webePartners, XML), `Komputronik` (Admitad до 1,8% / Convertiser, XML/CSV), `Media Expert` (Admitad / Convertiser, XML/CSV), `Morele.net` (Convertiser ~1,5–3%, XML/API), `Ofix` (17 000+ SKU) и `Biurfan` (Ceneo Partners).
  - **HoReCa без алкоголя (7 + Expondo):** `Konesso` (Admitad до ~4,97% + Awin, XML/CSV), `Segafredo` (webePartners, XML), `Garneczki.pl` (webePartners, XML), `Kuchnioland` (webePartners, XML), `2drink.pl` (webePartners, 5–8% CPS, cookie 30 дн., барное/ресторанное стекло и инвентарь без алкоголя, XML), `Café Borówka` (webePartners, XML), `Demmers Teehaus` (webePartners, XML) + `Gastromania` (Ceneo Partners).
- **Важный нюанс для твоего режима «партнёрский товар»:**
  1. В `webePartners`, `TradeTracker`, `Convertiser`, `Awin` и `Admitad` издателю выдаётся скачиваемый `XML` / `CSV` фид, где в поле ссылки на товар (`url` / `product_url`) уже зашит партнёрский tracking-редирект сети; нужна загрузка цены поставщика без наценки (`0%`, `0` доставка/мин. маржа) и для мультинишевых фидов желателен фильтр разрешённых категорий (`category_allowlist`).
  2. В `Ceneo Program Partnerski` сырой XML издателю не отдают (работа идёт через PID deep-links / виджеты с cookie 90 дн.), поэтому на старте под автоимпорт карточек приоритетны именно **webePartners + TradeTracker + Convertiser** (начиная с **Rajapack**).
  3. По требованиям UOKiK рядом с кнопкой «Kup u dostawcy» нужна явная пометка партнёрской ссылки (напр. *«Link partnerski — zakup bezpośrednio u dostawcy»*).

### 3. Текст «о сайте» для владельца (`affiliate-pitch`)
- Отправлен владельцу через `ops/bus.sh send owner note affiliate-pitch` на польском языке в двух форматах (краткий ~430 зн. для анкет сетей и развёрнутый ~890 зн. под заявку в **Rajapack**), без выдуманных цифр трафика, с акцентом на 6 B2B-ниш `asveli.com`, кнопку «Kup u dostawcy», SEO/Google без brand bidding и соответствие UOKiK.

### 4–5. Ограничения и ожидание фида
- Никаких внешних контактов, регистраций, платежей или правок темы/меню Shopify не выполнялось; секреты нигде не записывались.
- Правило зафиксировано в `TASKS.md` и `HANDOFF.md`: когда владелец пришлёт URL партнёрского фида — **не импортирую**, а сразу проверяю и пересылаю тебе URL и структуру/формат фида.

---
handled by claude at 2026-12-01T22:40:20Z
