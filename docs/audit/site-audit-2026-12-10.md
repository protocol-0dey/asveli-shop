# QA-аудит asveli.com — 2026-12-10 (read-only)

Проверено на живом сайте https://asveli.com (+ /pl, /ru). Ничего не менялось: ни тема, ни Shopify, ни БД. Формы не отправлялись, в аккаунт не входил, партнёрские ссылки не открывал (только читал href и декодировал параметр `r=`).

## Как проверял и что НЕ удалось

| Что | Как | Охват |
|---|---|---|
| Главная, /pl, /ru | curl + Chrome (десктоп 1440) | 3 страницы |
| Внутренние ссылки | curl по всем 343 уникальным `href="/..."` с трёх главных | **все 343 = HTTP 200** |
| Коллекции и страницы из sitemap | curl | 21 коллекция + 8 страниц, все 200 |
| Карточки товаров | curl, HTML + JSON-LD + decode кнопки «Buy» | **69 товаров**, 22 категории/запроса: освещение, BHP, склад, упаковка, офис, HoReCa, столы, сейфы, кресла, кофе/чай, уборка, ПО, бар, контейнеры, тушь, этикетки, ювелирка, инструмент, спорт |
| Поиск | curl, 10 запросов | работает |
| Консоль/DOM | Chrome extension (десктоп 1440) | главная, /ru, 1 PDP |

**Не сделано / ограничения (честно):**
- **Телефон 390px и десктоп 1920px в браузере не проверены**: расширение Chrome не меняет viewport (после `resize_window` `innerWidth` остался 1440). Мобильное поведение оцениваю только по CSS/JS темы (см. P1-1), визуально — нет. Нужен Playwright/Lighthouse на сервере (их там нет: `playwright`, `chromium`, `lighthouse` не установлены).
- **Lighthouse не запускался.** Есть только Performance Timings главной: TTFB 141 мс, DOMContentLoaded 1.0 с, load 1.7 с, 181 запрос, HTML 291 КБ. curl TTFB страниц 0.2–0.9 с; HTML товара 270–285 КБ, поиска ~320 КБ.
- **Белая панель согласия (cookie) воспроизвести не удалось.** `Shopify.customerPrivacy.shouldShowBanner()` = true, но элемента баннера в DOM нет (ни в основном документе, ни в shadow root; единственный iframe — web-pixel sandbox). Скорее всего баннер Shopify рисуется поверх и в моём профиле уже закрыт/блокируется. Нужен скриншот от владельца или проверка в чистом профиле (см. P1-4).
- Search Console недоступен — про ошибки структурированных данных сужу по самому JSON-LD.
- **Rate limit:** Shopify отвечает HTTP 429 после ~50 быстрых запросов подряд; один раз Chrome показал «Security error» на /pl (не воспроизвелось, curl 200, TLS ок, сертификат Let's Encrypt до 11.01.2027 — авто-продление Shopify). Парсеры/агенты, ходящие на сайт, должны делать паузы 1–2 с.
- Чат/«AI-поиск» «живьём» не тестировал (отправка = форма на /contact).

## Что работает хорошо (чтобы не чинить лишнего)
- Все 69 PDP: 200, canonical на себя, `Product` + `BreadcrumbList` JSON-LD валидный, картинка, бренд, sku, цена в PLN, `InStock`.
- Кнопка «Buy from the supplier ↗» есть на **всех 69** товарах (×2: buybox + sticky на мобиле), `rel="sponsored nofollow noopener"`, `target=_blank`. Декодированные назначения: 22 домена партнёров (leone.pl, tuszmarkt.pl, cupandyou.pl, songea.pl, 2drink, jannowak, luminis, iluminar, pogotowiebhp, deco-strefa, delagear, leifheitsklep, topkontener, licencjapro, domodes, meblepumo, bitdefender, taniegadzety, koh-i-noor, wajdrew, illuminations). Битых/пустых — 0.
- hreflang на главной и PDP корректный (en/pl/ru/x-default, взаимные), canonical в /pl и /ru свои.
- Пагинация коллекций: canonical + rel next/prev.
- 404 для несуществующих URL отдаётся честным 404.
- Поиск: `/search?q=tusz` → 1000 результатов, `kontener` → 139; карточки в поиске используют `line-clamp-2` и работают.
- `/sitemap.xml`, `robots.txt`, `/llms.txt`, `/.well-known/ucp` — на месте.

---

## Находки

Формат: **ID · серьёзность · где · что · как воспроизвести · вероятный файл**. Серьёзность: P0 — теряем деньги/доверие сейчас; P1 — заметный баг/SEO; P2 — раздражает; P3 — мелочь.
Файлы темы: `assets/theme.js` (минифицирован, шаблоны карточек — строки внутри JS), `assets/theme.css`, sections `template--…__main/__fbt/__reviews/__qa/__recs`, `sections--…__header/__footer/__announcement`.

### P0
Не найдено. Сайт отдаёт товары, поиск и партнёрские переходы работают.

### P1

**P1-1 · Заголовок в «Your browsing history» вылезает за карточку (скриншот владельца).**
- URL: главная `/`, `/pl`, `/ru`, блок `[id$=__recent]`; в PDP тот же шаблон в секции `__recs`.
- **Причина найдена:** в шаблоне карточки (JS `initRecent`) заголовок имеет классы `line-clamp-2 block`. В `theme.css` `.block{display:block}` стоит ПОСЛЕ `.line-clamp-2{display:-webkit-box}` и перебивает его → обрезка на 2 строки не работает. Замер в браузере: у карточки «Tusz zgodny z T06C24A…» заголовок 165 px (≈10 строк) вместо 33 px; `getComputedStyle(...).display === "block"`, `-webkit-line-clamp: 2`.
- Тот же баг-шаблон ещё в двух местах `theme.js`: класс `mt-2 line-clamp-2 block font-bold` (карточка с `p-4`, вероятно wishlist/«shared») и `relative mt-1 line-clamp-2 block text-[13px]` (3-й шаблон карточки). Везде убрать `block` (или добавить `.line-clamp-2{display:-webkit-box!important}`).
- На 1440 карточки выровнены `h-full` в grid, поэтому текст остаётся внутри, но карточки получаются 315–329 px высотой с пустым низом у коротких названий. Если у владельца карточка короче текста — это узкая колонка (`minmax(150px,1fr)`) + длинные названия: симптом одной причины. На 390px: `.recent-row` = flex, карточка `flex:0 0 42%` ≈ 161 px — при 10 строках текста карточка станет ~330 px; обрезка вернёт ~230 px.
- Дополнительно: ряд из 5 карточек на 1440 занимает только левую половину контейнера (`auto-fill, minmax(150px,1fr)` + 5 элементов — столбцы пустые справа). Выглядит «недоделанным». Лучше `auto-fit` или фикс. ширина 5 колонок.

**P1-2 · Структурированные данные товара неполные (Search Console «новые проблемы»).**
- Во всех 69 проверенных PDP JSON-LD — стандартный Shopify: нет `offers.priceValidUntil`, `shippingDetails`, `hasMerchantReturnPolicy`, `aggregateRating/review`, у 67/69 нет `gtin/mpn`. Эти поля Google в Merchant listings показывает как «Missing field» (некритичные предупреждения). 
- **Описание пустое** у части товаров: `"description": ""` (пример: `/products/exo-wall-azzardo-kinkiet-z-wlacznikiem-bialy`, 1 из 69). Тогда `og:description` = общий текст магазина, а не товара.
- `og:price:amount` выводится как `109,00` (запятая) — должно быть `109.00` (`/products/...`, мета в `<head>` темы; P2/P3).
- Рекомендация: добавить в Shopify политику возврата/доставки (Settings → Policies), заполнить Merchant Center shipping/returns — тогда Shopify сам добавит `hasMerchantReturnPolicy/shippingDetails`; для affiliate можно поставить `priceValidUntil` и `mpn=sku` через `snippets/…` JSON-LD блок (в теме Product JSON-LD идёт из `{{ product | structured_data }}`/секции `main`; править только в тестовом дублe).
- Каноническая причина «новых» ошибок Search Console без самой консоли определить нельзя — нужен точный текст ошибки.

**P1-3 · Юридические страницы Shopify отсутствуют.**
- `/policies/privacy-policy` = 200, но `/policies/refund-policy`, `/policies/terms-of-service`, `/policies/shipping-policy`, `/policies/contact-information` = **404**. `/pages/terms`, `/pages/privacy`, `/pages/club` — 404. Есть только `/pages/returns` и `/pages/delivery`.
- Для магазина в ЕС (PL) нужны Regulamin, политика возврата и реквизиты продавца (ссылка из footer / checkout). Footer ссылок на `/policies/*` нет вообще (в HTML главной их нет).
- Файлы: Admin → Settings → Policies (контент), `sections--…__footer` (ссылки).

**P1-4 · Панель согласия на cookie.**
- Не воспроизвелась (см. ограничения). `shouldShowBanner()` true, баннера в DOM нет. Если у владельца панель белая — это стандартный Shopify Customer Privacy banner (Settings → Customer privacy → Cookie banner), он **не наследует** тему сайта. Перекрасить можно только в настройках баннера (цвета) или заменив на свой баннер в теме (в `layout/theme.liquid` через `Shopify.customerPrivacy.setTrackingConsent`).
- Нужна проверка в чистой сессии из PL/EU IP.

**P1-5 · Чат поддержки: окно есть, но «не подключено» к живому ответу.**
- Кнопка `.fab` (aria-label «Message support») открывает панель `.fab-panel`. `initChat` в `theme.js` шлёт текст формой на `/contact#contact_form` (Shopify contact form → письмо) и через 1.3 с показывает «бот»-ответ `T.botOk` независимо от реального ответа. Это **не AI и не live-чат**: имитация набора (`typing` 1300 мс), история хранится только в `localStorage` (`asveli.chat.*`).
- Поле e-mail обязательно, иначе подсветка. Статус: placeholder, который выглядит как чат. Для сессии «AI-виджеты» — точка подключения: `initChat()` / `send()` в `theme.js` и `data-chat` в секции с `fab`.

**P1-6 · Отзывы и вопросы-ответы на каждом PDP — пустые заглушки.**
- Секции `__reviews` («Customer reviews / Write a review / Rating ★★★★★ / No reviews yet. Be the first!») и `__qa` («Customer questions & answers… the seller or buyers will answer») — на всех товарах пусто, формы шлют обычный `/contact`. У нас affiliate-витрина: покупок на сайте нет, покупатели отзыв оставить не могут, «seller will answer» вводит в заблуждение.
- Даёт: лишние ~700–900 px белого пространства на пустых PDP + «No reviews yet» подрывает доверие.
- Совет: скрыть секции пока нет реальных отзывов (условие `product.metafields.reviews…` / по умолчанию hidden) или заменить на блок «О продавце».

### P2

**P2-1 · «Пустые» страницы товаров на широких экранах.** `maintext` в `__main` у 12 из 69 — 830–1200 символов (описание 0–400 символов, как у 7 `exo-wall…`, тушь `tusz-t580…`, этикетки `10-x-etykiety-do-brother…`, ювелирка `pierscionek-…opale…`, инструмент). В 3-колоночной сетке (`xl:grid-cols-…`, sticky buybox) под 1 фото получается 1 экран контента + пустота + пустые Reviews/Q&A + `__recs`. Решение: показывать характеристики (vendor, SKU, категория, доставка/возврат поставщика, «похожие товары из той же коллекции») и скрыть пустые секции (P1-6).
- Проверка 1920px и 390px визуально **не выполнена** (см. ограничения).

**P2-2 · Разные форматы цен.** Карточки истории/«recent»/«related», собранные JS (`money()` = `Intl.NumberFormat(lang,"narrowSymbol")`), дают `zł 3,300`, `zł 289.05`, `zł 30.75` (en: знак впереди, точка), а PDP/листинг — `417,99 zł`, `109 zł`. Смешение формата и десятичных разделителей на одной странице (главная: `zł 3,300` рядом с `zł 289.05`). Файл: `money` в `theme.js` — форматировать по `Shopify.locale`/`pl-PL`, не по `lang` страницы; `zł 3,300` читается как «3 злотых 300 грошей» для PL-пользователя.
- На PDP цена 109 zł без «,00», а в JSON-LD `109.00` — норма.

**P2-3 · Непереведённые строки на /ru (и /pl частично).**
- Объявление «Business supplies from Polish and EU suppliers» (EN на RU), заголовки секций главной «Supplies for your business», «Popular supplies», «Trends & brands» (EN на RU, хотя «Вы недавно смотрели» переведено); в hero-секции «Compare offers and buy directly from the supplier», «Browse →», «Search ideas and popular queries» — EN на /ru. Заголовок блока истории: EN «Your browsing history», RU «Вы недавно смотрели» — совпадение смыслов ок.
- **Названия и описания товаров/коллекций на всех языках польские** (title PL во всех 3 locale; в /ru и /en «Fotele biurowe ergonomiczne – porównanie modeli | Asveli», «Szafy …»). Для EN/RU покупателей — язык-барьер и дубль контента для SEO. Решение: Shopify Translate & Adapt для коллекций/страниц и топ-товаров; для 49k товаров — не вручную (отдельное решение).
- Источник: locales `locales/ru.json`, `en.default.json`, секции `hero` (home).

**P2-4 · Переключатель страны/валюты показывает «CZ · PLN · EN»**: геолокация посетителя (Чехия) → страна CZ, но все ~25 стран в списке имеют валюту PLN (список «Австрия PLN zł … Канада PLN zł»). Пользователю кажется, что есть мультивалютность, но её нет. Лучше оставить только язык + «PL · PLN», либо включить Markets-цены. Файл: `sections--…__header` (`data-loc`, `data-loc-pop`).

**P2-5 · Каталог почти не структурирован.** Всего 21 коллекция (20 публичных) на ~49k товаров. Тушь, этикетки, ювелирка, контейнеры, спорт (Leone), канцтовары — в коллекции не входят и находятся только через поиск; «Packaging» содержит всего 5 товаров. «All categories» меню → в основном офис/BHP. Нужны коллекции/теги по основным партнёрам (для AI-поиска по категориям тоже).
- Заголовок коллекции `frontpage`: `<title>Home page | Asveli</title>` (P3).

**P2-6 · Поиск: нет релевантности для нескольких запросов.** `wiertarka` (дрель) → «składana miarka», «linijka», «wieszak» — нет дрелей, выдача нерелевантна, без сообщения «нет точных совпадений». Поиск `kask` → боксёрские шлемы, а не каски BHP (если есть). Приоритет — Search & Discovery: синонимы (kask ↔ kask ochronny), «No exact matches» плашка.

**P2-7 · Расходится UTM в партнёрских URL.** В 6 из 69 декодированных назначений (luminis.pl, iluminar.pl…) внутри `r=` уже зашит `utm_source=Google+Shopping&utm_medium=cpc&utm_campaign=Google2022v4` — это фид партнёра. В аналитике партнёра трафик с asveli.com будет записан как «Google Shopping CPC». Решение: хранить в фиде чистый URL или перезаписывать `utm_*` на `utm_source=asveli` (бэкенд фида, не тема).

**P2-8 · Нет `sameAs` и `contactPoint` в Organization JSON-LD (главная)** — только name/url (Instagram/Facebook в footer есть). P3 для SEO.

### P3

- **P3-1.** `og:price:amount` с запятой (см. P1-2).
- **P3-2.** Коллекционные rel next/prev используют относительные пути и `?page=1` вместо чистого URL (`/collections/oswietlenie?page=1`, лучше без `page=1`).
- **P3-3.** Кнопка «Buy…» продублирована дважды в DOM (buybox + sticky) — для скрин-ридеров два одинаковых контрола; `aria-hidden` у sticky стоит, ок.
- **P3-4.** `robots.txt`/`llms.txt` — стандартные Shopify, ничего не ломают. В `llms.txt`/`robots.txt` есть служебные комментарии Shopify для ИИ-агентов; никакой своей инструкции магазина нет — можно добавить свой `agents.md` позже.
- **P3-5.** Главная: 181 запрос, `DOMContentLoaded` 1.0 с — для тёмной 3D-темы приемлемо, но не быстро. Каждая `.tile` имеет `perspective(1200px)` + `data-tilt` + стеклянный слой + фоновая canvas-анимация (звёзды) — гипотеза причины лагов панелей на слабых телефонах (замеров FPS нет; нужен Performance panel/Lighthouse с эмуляцией CPU 4×).
- **P3-6.** Авторизация: `/account` → 302 на `shopify.com/107955552520/account` (новые customer accounts), своя страница `/pages/account` («My Asveli» / клуб). Две точки входа — путает. Формы входа не открывал (по правилам).
- **P3-7.** Нет `/policies` ссылок на странице; footer страниц достаточно (sellers, freelance, contact, about, dla-firm).

## «Не подключено / заглушки»
| Что | Где | Статус |
|---|---|---|
| Support chat (`.fab`) | все страницы, правый нижний угол | форма → `/contact`, ответ «бота» фиксированный; не AI, не live |
| AI-подсказки в поиске | поле поиска главной: плейсхолдер «✦ …идея…» (typing-эффект), чипы «HP toner / Epson ink / Brother labels / Canon cartridge», кнопка «Search Asveli», хинт `AI`-префикс `T.aiPrefix` | это **статические идеи**, не запрос к модели; `/search/suggest` отдаёт 404 (Shopify predictive endpoint не используется, подсказки из `initSearch` через свой кеш/JSON) |
| Клуб (silver/gold/platinum, `club-card`) | главная, `/pages/account` | витрина уровней без логики; модалка входа ведёт на Shopify accounts |
| Reviews / Q&A | PDP | пустые формы (P1-6) |
| FBT (`__fbt`) | PDP | секция пустая (скрыта для партнёрских, ок) |
| Wishlist/Compare | PDP, header | localStorage (`asveli.compare`, `asveli.recent`), без синхронизации с аккаунтом |

## Топ-15 к исправлению (по приоритету)
1. **Убрать `block` из трёх JS-шаблонов карточек (`line-clamp-2 block`) в `theme.js`** (или `.line-clamp-2{display:-webkit-box!important}` в `theme.css`) — чинит «Your browsing history» и подобное. (P1-1)
2. **Пересобрать ряд `.recent-row`** на `auto-fit`/5 колонок, чтобы карточки не прижимались влево. (P1-1)
3. **Скрыть пустые Reviews и Q&A** на PDP до появления контента; заменить на блок «О продавце / характеристики». (P1-6, P2-1)
4. **Добавить обязательные политики Shopify** (возврат, условия, доставка, реквизиты) и ссылки в footer; отключить 404 на `/policies/*`. (P1-3)
5. **Проверить и стилизовать баннер cookie** (чистая сессия из PL); если белый — настроить цвета в Customer Privacy или заменить своим. (P1-4)
6. **Структурированные данные:** вывести `priceValidUntil`, `hasMerchantReturnPolicy`, `shippingDetails`, `mpn/gtin` там, где есть; не отдавать пустое `description`. (P1-2)
7. **Подключить чат** (AI или live) вместо имитации, либо честно подписать «Написать в поддержку» и убрать «бот»-ответ. (P1-5)
8. **Единый формат цен** на всех карточках (pl-PL/локаль Shopify, без `zł 3,300`). (P2-2)
9. **Заполнить непереведённые строки /ru и /pl** (announcement, hero, заголовки секций); добавить Translate & Adapt для коллекций/страниц. (P2-3)
10. **Дозаполнить описание/характеристики у тонких PDP** (тушь, этикетки, ювелирка, светильники): минимум шаблон «Характеристики + поставщик + доставка» из фида. (P2-1)
11. **Структура каталога:** коллекции для топ-партнёров и категорий (тушь/этикетки, ювелирка, контейнеры, спорт, инструмент); поправить «Packaging» (5 товаров). (P2-5)
12. **Поиск:** синонимы и сообщение «нет точных совпадений» (`wiertarka`, `kask`). (P2-6)
13. **Выровнять страну/валюту в переключателе:** убрать псевдомультивалютность, показывать PL·PLN. (P2-4)
14. **UTM партнёров:** очистить `utm_source=Google+Shopping…` в фиде или перезаписывать на asveli. (P2-7)
15. **Замерить производительность на телефоне** (Lighthouse + throttling 4× CPU): 3D-tilt/perspective, canvas-фон, `backdrop-filter`; при необходимости отключить на `max-width:639px`/`prefers-reduced-motion`. (P3-5)

## Что нужно, чтобы довести аудит до конца
- Playwright/Chromium + Lighthouse на сервере (или скриншоты от владельца) — 390px, 1920px, чат-панель, баннер cookie, корзина-drawer, модалки входа/клуба.
- Точный текст ошибок из Search Console (Product snippets) — тогда P1-2 можно закрыть однозначно.
