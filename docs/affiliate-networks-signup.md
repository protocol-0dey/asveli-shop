# Регистрация в партнёрских сетях для ASVELI (инструкция для владельца)

Дата: **2026-12-06**.  
Назначение: пошаговая памятка для регистрации в ещё не открытых CPA-сетях (**Admitad**, **Tradedoubler Polska**, **Daisycon**, а также сети следующей очереди), чтобы закрыть пункт 3 задачи `more-suppliers-wave` и не дублировать уже созданные аккаунты.  
Источники: [docs/partners/README.md](partners/README.md), [docs/partners/outreach-batch-1.md](partners/outreach-batch-1.md), [docs/partners/prospects.csv](partners/prospects.csv), [docs/affiliate-programs.md](affiliate-programs.md).

> **Безопасность:** пароли, логины, банковские реквизиты и API-ключи никогда не передавайте в чат или git. После регистрации API-доступ (где сеть его поддерживает) подключается в админке ASVELI → **Подключения**.

---

## 1. Какие сети уже созданы (повторно НЕ регистрироваться)

| Сеть | Текущий статус (2026-12-06) | Что уже сделано / ждёт от владельца |
|---|---|---|
| **webePartners** | Подключена (`connections id=3`) | Одобрены и импортированы: `Top kontener`, `tuszmarkt.pl`, `Leifheit` (`12218`), `Jan Nowak` (`13118`), `2drink` (`10678`). Ожидают (`rel=1`): `RAJAPACK` (`5384`), `eTOMNAR` (`13749`), `Ameco` (`12769`), `Pogotowie BHP` (`12376`), `Delagear` (`13705`), `Koh-i-noor` (`12317`), `Diablo Chairs` (`13117`), `Districhem` (`12944`), `Segafredo` (`12747`); статус `rel=2` (`GetFeeds=[]`): `biurowe-szkolne.pl` (`12260`). Следующие 11 кандидатов ждут отдельного «да» владельца. |
| **Awin PL** | Аккаунт создан (`publisher ID 3178679`) | Поданы 8 заявок (`Proshop PL`, `Blitzhandel24 PL`, `MSI PL`, `Sony PL`, `GSMnet PL`, `Zelmer PL`, `Lampyiswiatlo PL`, `Abazur PL`). **Нужно от владельца:** платёжные реквизиты (IBAN) и верификационный депозит (~5 PLN/EUR, возвратный). |
| **Convertiser** | Аккаунт создан (`partners@asveli.com`) | Сайт `asveli.com` (`aXn7NjJxb2`) подтверждён метатегом, статус `OCZEKUJĄCA`. После аппрува — открытые `Akces-markt` (4%), `Komputronik` (1,5%) и заявка `Morele.net` (0,5%). **Нужно от владельца:** реквизиты для выплат. |
| **TradeTracker PL** | Аккаунт «Aleks Bilokon» в статусе `pendingApproval` | Повторную регистрацию не делать (будет дубль). После письма об одобрении запросить: **Kärcher Polska (eKarcher)**, **Biurwa**, **Jula**, **Merkury Market**, **Cyfrowe.pl**, **DrTusz**, **Rajapack**. |

---

## 2. Единые данные для регистрации во всех новых сетях

- **Сайт:** `https://asveli.com`
- **Рабочий e-mail:** `partners@asveli.com` *(личный Gmail владельца не указывать)*
- **Тип аккаунта:** `firma` — название компании, NIP, юридический адрес и IBAN для выплат владелец заполняет сам.
- **Источники трафика:** SEO-каталог и соцсети; **без licytacji fraz brandowych** (запрет контекстной рекламы на бренд рекламодателей); все партнёрские ссылки с `rel="sponsored"` и пометкой о сотрудничестве по требованиям **UOKiK**.
- **Посещаемость / «ruch miesięczny»:** честно указывать, что проект новый и точной статистики трафика ещё нет *(цифры не придумывать)*.

**Готовое описание площадки (PL — копировать в анкету):**

> ASVELI (https://asveli.com) to katalog produktów B2B dla firm: wyposażenie biura, elektronika i akcesoria, narzędzia, magazyn, BHP, HoReCa. Działamy wyłącznie w modelu afiliacyjnym — nie prowadzimy sprzedaży ani magazynu, a przycisk „Kup u dostawcy” kieruje klienta do sklepu partnera. Katalog obejmuje ponad 10 700 produktów. Wszystkie linki partnerskie mają atrybut rel="sponsored" i widoczne oznaczenie współpracy reklamowej zgodnie z wytycznymi UOKiK. Serwis jest nowy; ruch budujemy przez SEO i media społecznościowe. Nie licytujemy fraz brandowych i nie używamy linków w reklamach w wyszukiwarkach. Kontakt: partners@asveli.com.

---

## 3. Сети для регистрации сейчас (`Admitad`, `Tradedoubler`, `Daisycon`)

### A. Admitad (`https://www.admitad.com/pl/`)
- **Роль:** издатель (`webmaster` / `publisher`), фиды `XML` / `CSV` в карточке каждого оффера.
- **Какие программы сразу запросить после аппрува площадки:**
  1. **Baseus PL** (`baseus.pl`) — электроника и аксессуары (кабели, зарядки, периферия), открытая программа с `XML`-фидом (запрет Google Ads на бренд).
  2. **x-kom** (`x-kom.pl`) — крупный IT и оргтехника, `XML`-фид (cookie 1 день; как альтернатива — собственная программа SalesMasters).
  3. **Erli — Biznes i przemysł / Opakowania** (`erli.pl`) — `~2,56%–5,28% CPS`, `XML`/`CSV`-фид (тысячи B2B-позиций упаковки и промтоваров).
  4. **Castorama Polska** (`castorama.pl`) — до `4,8% CPS`, `XML`/`CSV`-фид (стеллажи, инструмент, упаковка, СИЗ; также есть в Convertiser).
  5. **Konesso** (`konesso.pl`) — до `~4,97% CPS`, кофемашины и кофе для офисов/HoReCa, `XML`/`CSV` (также есть в Awin).
  6. **vidaXL** (`vidaxl.pl`) — склад, мастерская, офисная мебель, HoReCa, `XML`/`CSV`.
  7. Дополнительно проверить в панели после входа: **Expondo PL**, **Komputronik** (`~1,8% CPS`), **Allegro** (`~2,36% CPS`, hold ~97 дн.).
- *Примечание:* программы **Media Expert**, **Morele** и **eMAG PL** в Admitad закрыты (Media Expert работает через собственную программу / Performers).

### B. Tradedoubler Polska (`https://www.tradedoubler.com/pl/`)
- **Форма регистрации:** `https://publishers.tradedoubler.com/pl/publishers/signup/` *(перед вводом данных убедитесь, что в браузере открыта боевая форма, без баннера «Środowisko UAT»)*.
- **Какие программы сразу запросить:**
  1. **Sferis** (ID `253464`) — `1,60%` CPS, электроника и офис, товарный фид в панели.
  2. **Vogel's PL** (ID `376231`) — крепления для мониторов и ТВ (офисы и переговорные), фид в панели.
  3. **Empik** (ID `289664`) — бумага, канцелярия, мелкая электроника (cookie 7 дн. post-click, 30 дн. pending), фид в панели.
  4. **Maxelektro.pl** (ID `360320`) — оргтехника / техника для офисных кухонь (cookie 30 дн.), фид в панели.
  5. **Kenwood PL** (ID `319954`, `6%` CPS), **Electrolux PL** (ID `328858`, product feed), **Philips PL** (ID `280597` — строгий запрет Google Ads).

### C. Daisycon (`https://www.daisycon.com/`)
- **Зачем регистрироваться:** даёт прямой доступ к одному из самых широких B2B-каталогов для нашей витрины.
- **Какие программы сразу запросить:**
  1. **VEVOR PL** (ID кампании `19581`) — инструмент, промышленность, склад, весы, HoReCa; товарный фид в панели Daisycon (условия комиссии по источникам 3–10% или 5% — уточнить в карточке после входа).
  2. **Manutan** (в Daisycon подтверждены NL/BE `17599` / `17835`; уточнить в панели, открыта ли PL или только через прямое B2B-письмо, которое уже отправлено на `manutan@manutan.pl`).

---

## 4. Сети второй очереди (после первых трёх)

| Сеть / площадка | Зачем подключать | Что учесть |
|---|---|---|
| **Webgains** (`https://www.webgains.com/`) | **Anker Central CEE** (`6%` CPS, PLN, PL-сайт, фид в панели) — зарядки, хабы, кабели. | Обычная регистрация издателя, запрет brand bidding. |
| **PartnerStack** (`https://market.partnerstack.com/page/packhelp`) | **Packhelp** (упаковка B2B с печатью, `5% recurring + 10%` бонус). | Продукты на заказ — без товарного XML-фида, ссылки на категории. |
| **Amazon Associates PL** (`https://affiliate-program.amazon.pl/signup`) | Офис, инструмент, электроника, расходники. | Требуются 3 продажи за 180 дней для доступа к PA-API; cookie 24 ч; обязательная подпись партнёра Amazon на сайте. |
| **CJ (Commission Junction)** (`https://www.cj.com/`) | **OBI PL** (инструмент, склад, химия, фид FTP/API). | Проверить также наличие DE/EU-программ с разрешённым PL-трафиком. |
| **Ceneo Program Partnerski** (`https://programpartnerski.ceneo.pl/`) | `Neopak`, `Kartony24`, `BHP-Gabi`, `Ofix` (17 000+ SKU), `Biurfan`, `Gastromania` (`65%` ставки Ceneo, cookie 90 дн.). | **Нет скачиваемого XML-фида** — только виджеты / PID deep-links. Подключать, когда захотим точечно добавить эти магазины без прямых фидов. |
