# Профили ASVELI в соцсетях (публичные ссылки, без паролей)

| Сеть | Ссылка | Имя | Статус |
|---|---|---|---|
| Facebook | https://www.facebook.com/asveli.official | Asveli | создана 2026-12-05, username задан 2026-12-06 |
| LinkedIn | — | — | регистрирует владелец |
| Instagram | https://www.instagram.com/asveli.official/ | @asveli.official | создан 2026-12-06; Business, связан с FB-страницей (Business Suite: «Asveli, asveli.official») |
| Pinterest | — | — | позже |
| X | — | — | позже |
| TikTok | — | — | по желанию |

После того как появится username FB, заменить ссылку на `https://www.facebook.com/asveli.official`, иначе в футере останется длинная ссылка с id.

## Ник
**Поправка 2026-12-06:** настоящий ник Instagram `asveli.official` (через точку), а не `asveli_official`. Видно в Business Suite и на instagram.com/asveli.official. Facebook тоже `asveli.official`, так что ник везде одинаковый. Для X, TikTok, Pinterest и YouTube точка в нике недопустима или нежелательна, там `asveli_official` (свободен на 2026-12-06).

### Исходная заметка: `asveli_official`
Устарело: считалось, что Instagram `asveli_official`. Проверено 2026-12-06 по публичным страницам: `asveli_official` свободен в X, TikTok, Pinterest и YouTube. В Facebook нельзя использовать `_`, там `asveli.official`, а если занят, то `asveliofficial`. Для LinkedIn адрес остаётся `linkedin.com/company/asveli`.

## Шаги в приложении Instagram (владелец, ~3 мин)
1. **Профиль → Редактировать → Ссылки → Добавить внешнюю ссылку** → `https://asveli.com`.
2. **Настройки → Тип аккаунта и инструменты → Переключиться на профессиональный → Бизнес**, категория `Shopping & retail`. Контакты не показывать.
3. **Редактировать профиль → Страница → Подключить** → выбрать страницу Facebook «Asveli» (вход в FB при этом делаете вы).

## Иконки в футере сайта (Claude)
Опубликовано 2026-12-06 с «да» владельца (коммит темы 4e5b3fc). LinkedIn: вставить ссылку в настройки секции «Подвал», код менять не нужно.
- Новый сниппет `snippets/social-links.liquid` с иконками FB, IG и LinkedIn, ссылки открываются в новой вкладке (`rel="noopener me"`).
- `sections/footer.liquid`: сниппет выводится в нижней строке подвала. В настройки секции «Подвал» добавлены поля Facebook, Instagram и LinkedIn. Пустое поле не выводится, LinkedIn пока пуст.
- Превью: `footer-preview-desktop.webp`, `footer-preview-mobile.webp`.
- Статус: опубликовано, ссылки проверены на живом сайте. 2026-12-06 ссылка Instagram исправлена на asveli.official (коммит темы a37155d).

## Опубликованные посты
| Дата | Пост | Где | Как |
|---|---|---|---|
| 2026-12-06 | #1 «Знакомство» + `post-01-start.png` | Facebook Asveli, Instagram asveli.official | Meta Business Suite, по просьбе владельца; от предложения рекламы отказались |
