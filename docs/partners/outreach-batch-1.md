# Пакет 1: заявки и индивидуальные письма (подготовка)

Дата: 2026-12-06. **Ничего не отправлено, формы не заполнены, регистраций нет.**

Как отправлять, когда будет «да» владельца на пакет:
- через форму программы или компании;
- или одним письмом 1:1 с **partners@asveli.com** (не с личного адреса владельца).

Других правил:
- без массовой рассылки;
- без вложений;
- без выдуманных цифр трафика.

Источник всех записей — `prospects.csv`. Там у этих строк стоят статусы `queued-batch1` (заявки) и `draft` (письма).

Многие страницы программ (euro.com.pl, mediaexpert.pl, x-kom, Allegro) блокируют автоматическое чтение (HTTP 403), а форма Amazon требует входа в аккаунт. Поэтому поля таких форм помечены «проверить в браузере». Мы их не угадывали.

## Часть A. 10 заявок в собственные программы

### Текст заявки (PL), общий

Его вставлять в поле «opis strony / sposób promocji», если оно есть:

> ASVELI (https://asveli.com) to katalog produktów B2B dla firm: wyposażenie biura, elektronika i akcesoria, narzędzia, magazyn, BHP, HoReCa. Działamy wyłącznie w modelu afiliacyjnym — nie prowadzimy sprzedaży ani magazynu, a przycisk „Kup u dostawcy” kieruje klienta do sklepu partnera. Katalog obejmuje ok. 10 700 produktów. Wszystkie linki partnerskie mają atrybut rel="sponsored" i widoczne oznaczenie współpracy reklamowej zgodnie z wytycznymi UOKiK. Serwis jest nowy; ruch budujemy przez SEO i media społecznościowe. Nie licytujemy fraz brandowych i nie używamy linków w reklamach w wyszukiwarkach. Kontakt: partners@asveli.com.

Для полей вида «ruch miesięczny» указывать правду: сайт новый, точной статистики пока нет. Цифру не придумывать.

### Что обычно нужно иметь под рукой

- сайт: asveli.com;
- e-mail: partners@asveli.com;
- тип: firma, с NIP и названием компании;
- адрес компании;
- IBAN для выплат.

Владелец вводит всё это сам. Пароли в чат и git не присылать.

| # | id | Программа | fit | Где подавать | Поля формы | Условия (публичные) | Примечание |
|---|---|---|---|---|---|---|---|
| 1 | 3 | **UGREEN EU (PL)** | 5 | Своей формы нет. Кнопки «Dołącz teraz» на https://eu.ugreen.com/pl/pages/partner-afiliacyjny ведут в Awin (express signup), Impact или CJ | поля Awin не читаются автоматически, проверить в браузере | до 15% (FAQ: «co najmniej 8%»), cookie 30 дней, одобрение за 2–3 дня, запрет ссылок в поисковой рекламе | Проще всего через **Awin**: основная сессия и так регистрирует Awin, после этого подать заявку в UGREEN |
| 2 | 5 | **Amazon Associates PL** | 5 | https://affiliate-program.amazon.pl/signup (нужен вход в аккаунт amazon.pl) | поля за логином. Известно: публичный сайт с оригинальным контентом, банковские данные (IBAN), налоговая анкета | сессия 24 ч после клика, корзина до 89 дней; запрет брендовых ключей; обязательная фраза «Jestem Partnerem Amazon i otrzymuję wynagrodzenie…»; выплата от 100 PLN | 3 продажи за 180 дней, иначе аккаунт закроют. Таблица комиссий за логином |
| 3 | 12 | **x-kom (SalesMasters)** | 4 | статья https://www.x-kom.pl/aktualnosci/6722-… (403 для бота), там ссылка на SalesMasters | проверить в браузере | Admitad: cookie 1 день | Альтернатива — через Admitad (основная сессия) |
| 4 | 14 | **Packhelp** | 4 | https://market.partnerstack.com/page/packhelp, кнопка «Apply to program» | проверить в браузере: форма PartnerStack, нужен аккаунт PartnerStack | ранее найдено: 5% recurring + 10% бонус (не перепроверено сегодня) | packhelp.com/affiliate-program/ отдаёт 404 |
| 5 | 22 | **RTV Euro AGD** | 3 | https://www.euro.com.pl/cms/program-partnerski.bhtml | проверить в браузере (403) | публичная таблица баллов (ранее) | — |
| 6 | 26 | **Empik** | 3 | https://empik.com/program-partnerski, кнопка «Zarejestruj się» ведёт в регистрацию Tradedoubler: https://publishers.tradedoubler.com/pl/publishers/signup/ | **шаг 1:** e-mail, пароль. **Шаг 2:** имя, фамилия, тип аккаунта (firma), деятельность, название компании, рег. номер (NIP). **Шаг 3:** адрес, страна, название сайта, URL, тип промоции, тематика. **Чекбоксы:** договор издателя, политика конфиденциальности | модели CPS, CPC или гибрид; бонус на старте после верификации | На странице регистрации висел баннер «Środowisko UAT»: перед вводом данных проверить, что это боевой адрес |
| 7 | 110 | **Media Expert** | 3 | https://www.mediaexpert.pl/lp,program-partnerski | проверить в браузере (403) | ранее: запрет SEM и брендовых фраз; регламент ссылается на сеть Performers | — |
| 8 | 21 | **Ceneo Program Partnerski** | 3 | https://programpartnerski.ceneo.pl/ (домен не резолвится из нашей среды) | проверить в браузере | по данным affi.io: CPC 0,20 PLN, cookie 90 дней, только трафик из PL | Только виджеты, фида нет |
| 9 | 37 | **Amazon PartnerNet DE** | 3 | https://partnernet.amazon.de/signup | как у Amazon PL | — | Отдельная регистрация. Можно отложить до первых продаж в PL |
| 10 | 33 | **Allegro (Allegro Share)** | 3 | allegro.pl, раздел Allegro Share (403 для бота) | проверить в браузере | награды баллами, а не деньгами | Самая слабая в пакете. Можно заменить, если владелец против |

Проверены и **не вошли** в пакет: у Botland, Coffeedesk и Morele собственная партнёрская программа не найдена (/program-partnerski отдаёт 404). У Morele есть только marketplace для продавцов и Brand Club.

## Часть B. 10 индивидуальных писем (компании без программы)

Тексты лежат в `docs/outreach-drafts/batch1-*.md`, по одному файлу на компанию.

Во всех письмах:
- польский язык, отправитель partners@asveli.com;
- один конкретный вопрос: есть ли программа или фид и на каких условиях;
- без вложений и обещаний.

| # | id | Компания | fit | Канал | Файл |
|---|---|---|---|---|---|
| 1 | 17 | Manutan Polska | 4 | manutan@manutan.pl | `batch1-manutan.md` |
| 2 | 19 | GGM Gastro | 4 | info@ggmgastro.pl / форма helpcenter | `batch1-ggm-gastro.md` |
| 3 | 16 | Kaiser+Kraft PL | 4 | kaiserkraft@kaiserkraft.pl (**проверить адрес**) / форма | `batch1-kaiser-kraft.md` |
| 4 | 13 | Hurtownia Przemysłowa | 4 | форма на сайте | `batch1-hurtownia-przemyslowa.md` |
| 5 | 38 | Green Cell | 3 | форма greencell.global/pl/kontakt | `batch1-green-cell.md` |
| 6 | 34 | TME | 3 | dso@tme.pl (у TME есть Product Data Feed CSV/TSV/XLSX по запросу) | `batch1-tme.md` |
| 7 | 36 | Strauss Polska (engelbert strauss) | 3 | info@strauss.pl | `batch1-strauss.md` |
| 8 | 42 | Hama Polska | 3 | форма «Zapytanie do firmy» | `batch1-hama.md` |
| 9 | 41 | Natec (Impakt S.A.) | 3 | форма pl.natec-zone.com/kontakt, тема «Współpraca» | `batch1-natec.md` |
| 10 | 44 | RS Components PL | 3 | sprzedaz@rspoland.com | `batch1-rs-components.md` |

Не вошли:
- Conrad и FlexiSpot: они есть в Awin, закрываются регистрацией в сети;
- Gembird и Lanberg: сайт не прочитался (ошибка TLS / 403), канал не подтверждён;
- GTX Group: DNS не отвечает.

Поправка в базе: у записи 41 (Natec) был неверный сайт `natec.com`, это голландская солнечная компания. Исправлено на `natec-zone.com`.

## Порядок после «да»

1. Владелец говорит «да» на часть A и/или часть B (можно поштучно).
2. Заявки подаёт владелец сам, в браузере, со своими данными. Письма уходят по одному с partners@asveli.com.
3. В `prospects.csv` статус меняется на `applied` (дата в `notes`), затем на `approved` или `rejected` по ответу.
4. Если ответа нет, повторно не пишем. Максимум одно напоминание через 14 дней, и только с «да» владельца.

## Статус на 2026-12-06 (после «да» владельца)

- **Часть B, e-mail: отправлено 6 писем**, по одному, с partners@asveli.com через Brevo (модуль почты, `from=partners`). Адресаты: Manutan, GGM Gastro, Kaiser+Kraft (адрес подтверждён на странице контактов), TME, Strauss, RS Components. Статус `applied`. Ответы придут на reply-to support@asveli.com, оттуда через catch-all в ящик владельца.
- **Часть B, формы (4): не отправлено.** Hurtownia Przemysłowa, Green Cell, Hama, Natec. Нужен браузер. Статус `approved_to_contact`.
- **Часть A (10 заявок): не подано.** Регистрации требуют данных и паролей владельца, подаёт владелец или основная сессия в браузере. Статус `approved_to_contact`.
- Повторно не пишем. Одно напоминание не раньше 2026-12-20 и только с «да» владельца.

### Формы, 2026-12-06 (после второго «да»)
- **Hama**: отправлено через «Zapytanie do firmy», страница подтвердила приём. Статус `applied`.
- **Natec**: отправлено, тема «Współpraca», ответ сайта «Wiadomość została wysłana poprawnie». Статус `applied`.
- **Green Cell**: не ушло, сайт ответил «Captcha error». Отправить вручную. Текст в `docs/outreach-drafts/batch1-green-cell.md`.
- **Hurtownia Przemysłowa**: не отправлено, в форме капча с картинкой. Отправить вручную через форму или письмом на публичный адрес kontakt@hurtowniaprzemyslowa.pl.
- В поле «имя» в формах указано «Zespół ASVELI», личные данные владельца не использовались.
- **Hurtownia Przemysłowa**: вместо формы отправлено письмо на kontakt@hurtowniaprzemyslowa.pl с partners@ (по «да» владельца). Статус `applied`.
- **Green Cell**: вместо формы отправлено письмо на публичный b2b@greencell.global с partners@. Статус `applied`. **Часть B закрыта: 10 из 10.**
