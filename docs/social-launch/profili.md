# Профили ASVELI в соцсетях (публичные ссылки, без паролей)

| Сеть | Ссылка | Имя | Статус |
|---|---|---|---|
| Facebook | https://www.facebook.com/profile.php?id=61597105927039 | Asveli | создана 2026-12-05; TODO: username `asveli.official` (у FB нет `_`, только точки), кнопка «Learn more» → asveli.com |
| LinkedIn | — | — | регистрирует владелец |
| Instagram | https://www.instagram.com/asveli_official/ | @asveli_official | создан 2026-12-06 владельцем; bio и аватар есть. TODO (в приложении): ссылка asveli.com, Business-аккаунт, связь с FB-страницей |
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
В теме Asveli пока нет настроек соцсетей: в `sections/footer.liquid` и `settings_schema.json` нет полей social. Нужно добавить:
- поля ссылок в `settings_schema.json`;
- блок иконок в футер.

Это небольшая правка кода темы. Порядок: собрать ссылки FB, LinkedIn и IG → `git pull` → правка → скриншот владельцу → «да» → публикация.
