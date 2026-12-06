# Профили ASVELI в соцсетях (публичные ссылки, без паролей)

| Сеть | Ссылка | Имя | Статус |
|---|---|---|---|
| Facebook | https://www.facebook.com/asveli.official | Asveli | создана 2026-12-05, username задан 2026-12-06 |
| LinkedIn | — | — | регистрирует владелец |
| Instagram | https://www.instagram.com/asveli_official/ | @asveli_official | создан 2026-12-06; Business, связан с FB-страницей (Business Suite: «Asveli, asveli_official») |
| Pinterest | — | — | позже |
| X | — | — | позже |
| TikTok | — | — | по желанию |

После того как появится username FB, заменить ссылку на `https://www.facebook.com/asveli.official`, иначе в футере останется длинная ссылка с id.

## Единый ник: `asveli_official`
Instagram зарегистрирован как `@asveli_official`, поэтому дальше используем этот ник везде вместо `asvelipl`. Проверено 2026-12-06 по публичным страницам: `asveli_official` свободен в X, TikTok, Pinterest и YouTube. В Facebook нельзя использовать `_`, там `asveli.official`, а если занят, то `asveliofficial`. Для LinkedIn адрес остаётся `linkedin.com/company/asveli`.

## Шаги в приложении Instagram (владелец, ~3 мин)
1. **Профиль → Редактировать → Ссылки → Добавить внешнюю ссылку** → `https://asveli.com`.
2. **Настройки → Тип аккаунта и инструменты → Переключиться на профессиональный → Бизнес**, категория `Shopping & retail`. Контакты не показывать.
3. **Редактировать профиль → Страница → Подключить** → выбрать страницу Facebook «Asveli» (вход в FB при этом делаете вы).

## Иконки в футере сайта (Claude)
Опубликовано 2026-12-06 с «да» владельца (коммит темы 4e5b3fc). LinkedIn: вставить ссылку в настройки секции «Подвал», код менять не нужно.
- Новый сниппет `snippets/social-links.liquid` с иконками FB, IG и LinkedIn, ссылки открываются в новой вкладке (`rel="noopener me"`).
- `sections/footer.liquid`: сниппет выводится в нижней строке подвала. В настройки секции «Подвал» добавлены поля Facebook, Instagram и LinkedIn. Пустое поле не выводится, LinkedIn пока пуст.
- Превью: `footer-preview-desktop.webp`, `footer-preview-mobile.webp`.
- Статус: опубликовано, ссылки проверены на живом сайте.
