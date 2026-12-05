# Профили ASVELI в соцсетях (публичные ссылки, без паролей)

| Сеть | Ссылка | Имя | Статус |
|---|---|---|---|
| Facebook | https://www.facebook.com/profile.php?id=61597105927039 | Asveli | создана 2026-12-05; TODO: username `asvelipl`, кнопка «Learn more» → asveli.com |
| LinkedIn | — | — | регистрирует владелец |
| Instagram | — | — | регистрирует владелец (Business, связать с FB-страницей) |
| Pinterest | — | — | позже |
| X | — | — | позже |
| TikTok | — | — | по желанию |

После того как появится username FB, заменить ссылку на `https://www.facebook.com/asvelipl`, иначе в футере останется длинная ссылка с id.

## Иконки в футере сайта (Claude)
В теме Asveli пока нет настроек соцсетей: в `sections/footer.liquid` и `settings_schema.json` нет полей social. Нужно добавить:
- поля ссылок в `settings_schema.json`;
- блок иконок в футер.

Это небольшая правка кода темы. Порядок: собрать ссылки FB, LinkedIn и IG → `git pull` → правка → скриншот владельцу → «да» → публикация.
