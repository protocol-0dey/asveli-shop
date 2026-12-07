# База потенциальных партнёров ASVELI (`prospects.csv`)

Дата сбора: **2026-12-05**. Собрано только из открытых источников. **Никому не писали, никаких заявок, регистраций и писем не было.** Для любого контакта нужно отдельное «да» владельца. Массовые холодные рассылки запрещены правилами проекта.

Охват: всё, **кроме webePartners**. Её ведёт Аргон в задаче `more-suppliers-wave`. Записи из `docs/affiliate-programs.md` и `docs/suppliers.md` сюда не дублировались. Исключения — 6 сетей и площадок (TradeTracker, Awin, Convertiser, Admitad, Ceneo, Allegro): по ним здесь шаг регистрации или новые данные.

## Сводка

**108 записей.** Проверка источника:
- `verified=yes` — 36: факт подтверждён публичной страницей из колонки `source`;
- `partly` — 15: есть только данные агрегатора или программа соседней страны;
- `no` — 57: компания в нише известна, но программа или фид не проверены. Перед контактом их нужно проверить.

Количество товаров нигде не выдумано. Если цифра не опубликована, в поле стоит «n/d» или «nie podano publicznie». Комиссии указаны только там, где их нашли публично, со ссылкой. Если источники расходятся, это отмечено.

| Категория (основная) | Записей |
|---|---:|
| Электроника и аксессуары (кабели, зарядки, периферия, GSM) | 22 |
| Партнёрские сети и маркетплейсы (multi) | 18 |
| Инструмент | 12 |
| Оргтехника и расходники | 9 |
| Промышленное снабжение | 7 |
| HoReCa (без алкоголя) | 7 |
| Офисная мебель | 7 |
| Офис и канцелярия | 5 |
| Склад | 5 |
| BHP / спецодежда | 5 |
| Магазины электроники и оргтехники | 4 |
| Уборка и гигиена | 4 |
| Упаковка | 3 |

Оценка пригодности (`fit_score`) для партнёрского каталога без склада:
- 5 — 5 записей;
- 4 — 14;
- 3 — 34;
- 2 — 53;
- 1 — 2.

Оптовики и дистрибьюторы (Hurtel, 4kom, Incom, ALSO и др.) получают низкую оценку намеренно. Их модель — закупка или дропшиппинг, а не комиссия. Они пригодятся, если владелец решит добавить дропшиппинг.

## Топ-20: с чего начать

| # | Партнёр | Категория | Как работать | Почему |
|---|---|---|---|---|
| 1 | **VEVOR PL** | инструмент, промышленность, HoReCa, склад | Daisycon, кампания 19581 | Самый широкий B2B-ассортимент в одной программе. Комиссия 5% или 3–10% (источники расходятся) |
| 2 | **Amazon Associates PL** | всё | собственная программа | Огромный выбор офисных, инструментальных и электронных SKU. Нужен PA-API (после 3 продаж) |
| 3 | **UGREEN EU (PL)** | электроника и аксессуары | собственная программа на сайте | До 15%, есть публичный партнёрский адрес affiliate@ |
| 4 | **Awin** (регистрация) | сеть | — | Открывает Conrad, Kaiser+Kraft, FlexiSpot, AliExpress PL |
| 5 | **TradeTracker PL** (регистрация) | сеть | — | Cyfrowe.pl плюс уже выбранные Jula, Biurwa, Merkury |
| 6 | **Anker Central CEE** | аксессуары | Webgains | 6%, программа на рынок PL |
| 7 | **Baseus PL** | аксессуары | Admitad | Программа открыта |
| 8 | **x-kom** | электроника, оргтехника | Admitad или своя SalesMasters | Крупный IT-магазин с разделом для компаний |
| 9 | **Conrad Electronic** | электроника, промышленность | Awin (DE/Int.) | Чистый B2B-профиль. Нужно проверить, засчитывается ли трафик из PL |
| 10 | **Kaiser+Kraft** | склад, мебель | Awin (9 стран, PL нет) | Эталонный B2B. Нужно спросить про PL |
| 11 | **Manutan** | склад, офис, BHP | Daisycon (NL/BE) | Нужно спросить про PL |
| 12 | **Hurtownia Przemysłowa** | промышленное снабжение | фид через Base.com | Готовый фид. Спросить про комиссионную модель |
| 13 | **Packhelp** | упаковка | PartnerStack | Польский бренд. 5% recurring + 10% бонус за первый заказ |
| 14 | **FlexiSpot** | офисная мебель | Awin | Электрические столы. Проверить наличие PL |
| 15 | **Tradedoubler PL** (регистрация) | сеть | — | Sferis, Vogel's, Empik, Maxelektro |
| 16 | **Daisycon** (регистрация) | сеть | — | Нужна для VEVOR |
| 17 | **RTV Euro AGD** | электроника | собственная программа | Публичная таблица комиссий |
| 18 | **Sferis** | электроника, офис | Tradedoubler 253464 | 1,6% |
| 19 | **Vogel's PL** | крепления мониторов | Tradedoubler 376231 | Оснащение офисов |
| 20 | **GGM Gastro** | HoReCa | проверить Awin DE или спросить | Большой онлайн-каталог гастрооборудования (не проверено) |

## Что нужно сделать владельцу (регистрации)

Пароли и ключи в чат и в git **не присылать**. После регистрации API-доступ подключается через админку, раздел «Подключения». Провайдер Awin там уже есть.

Для всех сетей нужны:
- сайт asveli.com;
- описание каталога: партнёрский B2B-каталог с кнопкой «Kup u dostawcy»;
- источники трафика: SEO и соцсети, **без licytacji fraz brandowych**;
- реквизиты для выплат: NIP, IBAN.

По сетям:
1. **Amazon Associates PL** (affiliate-program.amazon.pl). Регистрация с NIP, сайт asveli.com, налоговая анкета. За 180 дней нужно 3 продажи, иначе аккаунт закроют. Только после этого откроется PA-API для импорта.
2. **Awin** (awin.com/pl). Регистрация издателя (publisher). Возвратный депозит за верификацию. Затем заявки в программы Conrad, Kaiser+Kraft, FlexiSpot, AliExpress PL.
3. **TradeTracker PL**. Регистрация издателя, затем заявки в Cyfrowe.pl и в программы из `affiliate-programs.md`.
4. **Daisycon**. Регистрация издателя, затем заявка в VEVOR (PL).
5. **Tradedoubler**. Регистрация издателя, затем Sferis, Vogel's PL, Empik.
6. **Admitad**. Регистрация, затем x-kom, Baseus PL.
7. **Webgains**. Регистрация, затем Anker Central CEE.
8. **PartnerStack**. Регистрация, затем Packhelp.
9. **UGREEN, RTV Euro AGD, Empik (собственные программы)**. Форма на странице программы.
10. **CJ**: OBI PL. Сеть второй очереди.
11. **eBay Partner Network** и **Partnerize**: низкий приоритет.

По записям с `type` = brand, distributor или wholesale: нужен **индивидуальный** запрос через форму на сайте. Писать только после «да» владельца, по одному, без рассылок. Черновики писем можно добавить в `docs/outreach-drafts/`, это зона Аргона: согласовать.

## Как обновлять статусы

Колонка `status` в `prospects.csv`. Значения по порядку:

| status | Значение |
|---|---|
| `new` | собрано, не проверено вручную |
| `checked` | страница программы или фида открыта и проверена, `verified` обновлён |
| `approved_to_contact` | владелец сказал «да» на заявку или письмо |
| `applied` | заявка в сеть или программу подана, дата в `notes` |
| `approved` / `rejected` | ответ программы |
| `feed_connected` | фид добавлен в `supplier_feeds` (`mode=affiliate`), dry run пройден |
| `live` | товары опубликованы на asveli.com |
| `dropped` | не подходит, причина в `notes` |

Правила:
- одна строка на компанию;
- `id` не переиспользовать;
- новые записи добавлять в конец со `status=new`;
- даты писать в `notes` в формате `YYYY-MM-DD`;
- в CSV не вносить логины, ключи и личные адреса. Разрешены только публичные каналы: форма, страница программы, общий адрес вроде affiliate@ или b2b@.

## Колонки CSV

- `id`, `name`, `website`;
- `category`, `region`;
- `type`: network, own program, brand, wholesale/dropship, distributor;
- `how_to_cooperate`, `program_link`;
- `feed`: формат;
- `products_approx`: только публичные цифры;
- `commission_terms`;
- `contact_channel`: только публичные каналы;
- `fit_score` (1–5), `fit_reason`;
- `source`: ссылка, где проверен факт;
- `verified`: yes, partly или no;
- `status`, `notes`.

## Маркетплейсы как партнёрские программы (`category=marketplace-publisher`)

Добавлено 2026-12-05 по запросу сессии соцсетей. Это программы, где ASVELI выступает издателем (publisher) и ставит ссылки на маркетплейс. Ни один из девяти маркетплейсов **не найден в webePartners**.

| Маркетплейс | Есть программа | Сеть | Фид | Что сделать владельцу |
|---|---|---|---|---|
| Amazon.pl | да | собственная (Associates PL) | нет, есть PA-API после 3 продаж | Регистрация на affiliate-program.amazon.pl (NIP, налоговая анкета) |
| Amazon.de | да | собственная (PartnerNet) | PA-API | Отдельная регистрация на partnernet.amazon.de |
| Allegro | частично | Allegro Share (программа рекомендаций, награды баллами). Есть данные о программе в Awin, но источник ненадёжный | нет | Изучить регламент Allegro Share. Проверить Allegro в Awin после регистрации там |
| Empik | да | собственная + Tradedoubler (289664) | фид в Tradedoubler | Форма на empik.com/program-partnerski или через Tradedoubler |
| Ceneo | да | собственная, CPC 0,20 PLN за переход (по данным affi.io), только трафик из PL | нет, только виджеты | Регистрация в программе партнёров Ceneo. BuyBox — механизм для продавцов, нам не нужен |
| eMAG | нет (в PL) | Admitad PL закрыт, Profitshare работает только для RO | — | Ничего: eMAG ушёл из PL в 2020 |
| Media Expert | да | собственная, регламент ссылается на сеть Performers | уточнить | Форма на mediaexpert.pl/lp,program-partnerski. Запрет SEM и фраз с брендом |
| x-kom | да | Admitad (cookie 1 день) + собственная SalesMasters | XML в Admitad | Регистрация в Admitad или SalesMasters |
| Morele | неясно | Affilitizer показывает одну активную сеть, Admitad закрыт | уточнить | Проверить в Convertiser и Admitad после регистрации |

Поправки к `docs/affiliate-programs.md`:
- у Media Expert сейчас **собственная** программа, а не Admitad или Convertiser;
- у Morele сеть не подтверждена.

## Сети: статус (2026-12-06)
- TradeTracker PL: аккаунт издателя «Aleks Bilokon» уже существует (TradeTracker ID), статус — ожидает одобрения (pendingApproval). Новую регистрацию не отправляли (был бы дубль). Владелец решил ждать письма, в поддержку не писали.
- Awin: аккаунт издателя ASVELI создан 2026-12-06, publisher ID 3178679 (кабинет открывается; проверка/верификационный платёж — владелец). Заявки в программы ещё не подавали.
- Convertiser: аккаунт издателя (частный, partners@asveli.com) создан 2026-12-06, кабинет открывается. Нужно: добавить сайт asveli.com, данные для выплат (владелец).
- Admitad, Tradedoubler, Daisycon: ещё не регистрировались.

## Заявки в программы сетей — одобрено владельцем 2026-12-06
- webePartners (26): Biurowe-Szkolne, DrTusz, Sklep HP, ale.pl, Koh-i-Noor, SklepFC (Faber-Castell), Diablo Chairs, Delagear, Kupmeble, Rajapack, SuperButelki, Fast Service24, Jan Nowak, Wkretarka, Rojam Store, Pogotowie BHP, AlmaMed, Districhem, Cleangang, Leifheit, Nano24, Segafredo, Garneczki, Kuchnioland, 2drink, (+ Biurwa если есть в webePartners).
- Awin (8): Proshop PL, Blitzhandel24 PL, MSI PL, Sony PL, GSMnet PL, Zelmer PL, Lampyiswiatlo PL, Abazur PL.
- Convertiser (3, после одобрения сайта): Akces-markt.pl, Komputronik.pl, Morele.net.
Статус подачи — ниже по мере выполнения.

### Статус подачи (2026-12-06)
**webePartners** (через API GetPrograms: из 26 одобренных в сети доступны только 10; DrTusz, Sklep HP, ale.pl, Faber-Castell, Kupmeble, SuperButelki, Fast Service24, Wkretarka, Rojam, Cleangang, Nano24, Garneczki, Kuchnioland — в webePartners больше нет):
- приняты сразу: Leifheit (12218), Jan Nowak (13118), 2drink (10678);
- ждут решения магазина: Pogotowie BHP (12376), Delagear (13705), Koh-i-noor (12317), Diablo Chairs (13117), Districhem (12944), Segafredo (12747);
- пропущено: AlmaMed (13565) — регламент запрещает тематические порталы, соцсети, блоги, сравнения.
- уже были: Rajapack/eTOMNAR/Ameco (rel=1), biurowe-szkolne (rel=2), tuszmarkt (активна).
- кандидаты на следующую волну (не одобрены владельцем): Lantre, Inter4U, Tanie Gadżety, PANCERNIK, Crong, Bizon Mobile, MediaSklep24, Newell, Solve24, TOOLES.PL, Kreator Koszulek.

**Awin** (заявки отправлены с описанием asveli.com, условия проверены — каталоги/контент разрешены): Proshop PL (21730), Blitzhandel24 PL (20237), MSI PL (130773), Sony PL (116819), GSMnet PL (131902, в условиях текст про gsmnet.ie), Zelmer PL (116615), Lampyiswiatlo PL (25847), Abazur PL (114380).
- Proshop: Awin помечает «Exposure Level 2» (рекламодатель превысил кредитный лимит) — выплаты могут задерживаться.
- В Awin есть также Samsung PL, AliExpress PL — не подавали (не было в списке).

**Convertiser**: сайт asveli.com добавлен (ID aXn7NjJxb2), домен подтверждён метатегом в теме (с «да» владельца), статус OCZEKUJĄCA. Akces-markt (4%) и Komputronik (1,5%) — открытые, ссылки после одобрения сайта. Morele.net (0,5%) — заявку можно подать только после одобрения сайта.

### Импорт принятых программ (2026-12-06)
- supplier_feeds id=3 Leifheit (LH, 519), id=4 Jan Nowak (JN, 851; 45 пропущено invalid_description), id=5 2drink (DK, 865) — webePartners, формат Nokaut → `format=xml` + mapping (offer/name/price/image/producer/availability/url), utf-8, mode=affiliate.
- Наличие текстом ("out of stock") → 0: правка supplier-feeds.js + test/feed-availability.test.js (commit 7495d19). **Фиды 3–5 стоят active=0**, пока сервер не перезапущен с этим кодом (иначе плановый прогон старым кодом поставит товарам «нет в наличии» неизвестный остаток). После деплоя — включить active=1.
- Категории: по ключевым словам 250; остальные вручную по профилю магазина: LH→cleaning (436), JN→warehouse/storage (705), DK→horeca/horeca-equipment (844).
- В Shopify уходят черновиками через плановую синхронизацию. Публикация — только с «да» владельца (очередь docs/publish-queue/).

## 2026-12-06 — новая волна webePartners (кандидаты, ждут «да» владельца)
Все с XML-фидом. Подобраны под офис/B2B/HoReCa/уборку, без косметики и одежды.
| ID | Программа | % | Почему |
|---|---|---|---|
| 13713 | Licencja Pro | 20 | лицензии Windows/Office для фирм |
| 12403 | Bitdefender | 20 | антивирус для фирм |
| 13726 | Crong | 20 | аксессуары к ноутбукам/телефонам |
| 13801 | Kreator Koszulek | 10 | одежда с логотипом фирмы |
| 12258 | Cup&You | 10 | кофе для офиса |
| 13707 | PLAUD | 8 | AI-диктофоны для встреч (~800 zł) |
| 12770 | Ameco Home | 8 | мебель |
| 12681 | Classbach | 8 | мелкая техника для кухни/офиса |
| 13785 | Iluminar | 8 | освещение |
| 13134 | Cafes Guilis | 7 | кофе для HoReCa |
| 12509 | RoboJet | 6 | роботы-пылесосы, уборка |
| 11861 | TOOLES.PL | 5 | инструменты, склад |
| 3209 | Tanie Gadżety | 5 | рекламные гаджеты для фирм |
| 13751 | Newell | 5 | батареи, зарядки, кабели |
| 12119 | Stadler Form | 4 | очистители воздуха в офис |

---

## Большая база партнёров (`prospects-big.csv`)

Дата обновления: **2026-12-07** (ветка `argon/partners-base-fix`). Всего в [`prospects-big.csv`](./prospects-big.csv): **4407 уникальных компаний** (уникальность строго по нормализованному домену `domain`).

### Правила приоритетов и соблюдение ограничений
- **`Priority A` ставится только при наличии действующей партнёрской программы** (`networks != none/n/d`) или подтверждённого фида с моделью `affiliate` в целевых категориях ASVELI. Оптовики и магазины без партнёрской программы получают **`Priority B`** (если подтверждён товарный фид `has_feed=yes`) либо **`Priority C`**.
- Сбор и догрузка публичных комиссий выполнены **только из открытых источников**, без обхода капчи/логинов/WAF, с соблюдением `robots.txt` (~1 запрос/сек на домен). Сайты с PoW/защитой (`panoramafirm.pl`) и запретом каталогов в `robots.txt` (`trustedshops.pl/shoplist/`) пропущены.
- **Никаких контактов, писем и заявок не отправлялось.**
- **RODO**: 0 личных имён и личных e-mail в контактах (только корпоративные формы / `info@` / `b2b@` / панели сетей).
- Существующие записи из `prospects.csv` и партнёры из CRM / активные и ожидающие программы `webePartners` (`relationId != 0`) сохранены без дублей с отметкой `status=existing` (**142** строк); приватные издательские URL XML-фидов в git не сохранялись.

### Сводка по приоритетам, верификации и фидам

| Метрика | Кол-во | Доля |
|---|---:|---:|
| Приоритет A (действующая партнёрская программа в категориях ASVELI) | 275 | 6.2% |
| Приоритет B (оптовики с XML/CSV-фидом `has_feed=yes` + смежные программы сетей) | 788 | 17.9% |
| Приоритет C (B2B-компании/производители без программы и фида + непрофильный ритейл) | 3344 | 75.9% |
| Статус `existing` (`prospects.csv` + CRM / `webePartners` rel!=0) | 142 | 3.2% |
| Статус `new` (новые кандидаты) | 4265 | 96.8% |
| Программы с названной сетью (`networks != none/n/d`), из них с публичной `commission_pct`: 521 | 936 | 21.2% |
| Верификация `yes` (программа/XML-интеграция подтверждена) | 1569 | 35.6% |
| Верификация `partly` (открытый каталог/домен проверен) | 2784 | 63.2% |
| Верификация `no` (непроверенная заметка) | 54 | 1.2% |
| Товарный фид `has_feed=yes` | 1161 | 26.3% |
| Товарный фид `has_feed=unknown` | 3240 | 73.5% |
| Товарный фид `has_feed=no` | 6 | 0.1% |

### Сводка по партнёрским сетям и прямым каналам

| Сеть / канал | Компаний | Источник |
|---|---:|---|
| none | 3313 | Прямые B2B-магазины, производители и XML-оптовики (Shoper, Apilo, Sky-Shop, BiznesFinder, Opineo, Okazje, suppliers.md) |
| webePartners | 360 | Авторизованный API `GetPrograms` (`webepartners.pl`) + публичные карточки `webepartners.pl` |
| TradeTracker | 333 | `tradetracker.com/pl/campaigns/` + `campaign-sitemap.xml` (ставки CPS скрыты за логином) |
| Tradedoubler | 200 | `directory.tradedoubler.com/pl/programs?ps[countryCodes][]=PL` (публичные ставки сегментов) |
| n/d | 158 | `affilitizer.com/programs/*.pl` (сеть требует логина в Affilitizer или уточнения) |
| Admitad | 53 | `admitad.com/store/offers/*-pl/` (публичные ставки Commission per sale) |
| Awin | 25 | `ui.awin.com/merchant-profile/*`, `prospects.csv`, `docs/affiliate-programs.md`, `affilitizer.com` |
| INIS | 25 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| CityAds | 18 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Convertiser | 13 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Adtraction | 10 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Ceneo | 7 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| direct | 6 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| FlexOffers | 6 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| CJ | 4 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Webgains | 3 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Daisycon | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Amazon | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Sale Gains | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| MyLead | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Partnerize | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| LeadAlliance | 2 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| PartnerStack | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Allegro | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| eBay | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| NetSalesMedia | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| Belboon | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| dgmaxinteractive | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |
| WeDare | 1 | Открытые каталоги сетей (`affilitizer.com`, `docs/affiliate-programs.md`, `prospects.csv`) |

### Сводка по категориям ASVELI (`our_category`)

| Категория ASVELI | Компаний | В т.ч. Priority A |
|---|---:|---:|
| `home` | 563 | 58 |
| `lighting-electric` | 296 | 10 |
| `furniture` | 285 | 39 |
| `electronics` | 271 | 56 |
| `packaging` | 257 | 5 |
| `tools` | 241 | 6 |
| `cleaning` | 217 | 10 |
| `office-supplies` | 196 | 5 |
| `fashion` | 170 | 0 |
| `beauty` | 146 | 0 |
| `horeca-equipment` | 144 | 1 |
| `warehouse` | 142 | 3 |
| `bhp-workwear` | 130 | 2 |
| `horeca-food` | 123 | 5 |
| `new:software-b2b` | 113 | 12 |
| `new:finance-b2b` | 100 | 0 |
| `bhp` | 91 | 6 |
| `sport` | 91 | 0 |
| `computers` | 78 | 13 |
| `building-materials` | 74 | 0 |
| `gifts-jewelry` | 67 | 0 |
| `baby-kids` | 60 | 0 |
| `office-b2b` | 58 | 11 |
| `services` | 55 | 0 |
| `new:travel` | 53 | 0 |
| `office-tech` | 52 | 5 |
| `packaging-boxes` | 50 | 1 |
| `food` | 46 | 0 |
| `new:books-media` | 44 | 0 |
| `auto` | 35 | 0 |
| `pets` | 24 | 0 |
| `horeca` | 23 | 9 |
| `new:education-b2b` | 22 | 0 |
| `new:marketplace` | 17 | 12 |
| `garden` | 15 | 0 |
| `new:affiliate-network` | 13 | 0 |
| `new:health-supplements` | 13 | 0 |
| `new:erotica-adult` | 11 | 0 |
| `building` | 9 | 0 |
| `kitchen` | 4 | 4 |
| `logistics-services` | 3 | 0 |
| `photo-video` | 2 | 2 |
| `kids` | 1 | 0 |
| `auto-accessories` | 1 | 0 |
| `bhp-gloves` | 1 | 0 |

### Топ-100 Priority A и дропшиппинг-резерв

Рабочий список программ в партнёрских сетях для старта заявок (плюс отдельный раздел по XML-оптовикам под дропшиппинг): **[`top-100-priority-a.md`](./top-100-priority-a.md)**.
