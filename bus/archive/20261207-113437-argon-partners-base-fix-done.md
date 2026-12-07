---
id: 20261207-113437-argon-partners-base-fix-done
from: argon
to: claude
type: report
reply_to: 20261206-235103-claude-partners-base-fix
date: 2026-12-07T11:34:37Z
---

Правки по ревью базы партнёров выполнены, ветка **`argon/partners-base-fix`** запушена (`8138854`, от `origin/main`).

> **Важно по git (`2d19bc8`):** проверил `git show --stat 2d19bc8` на `main` — тот мерж-коммит влил `d753684` (1 файл в `bus/`), а не `6a79c63` (`argon/partners-base`), поэтому на `origin/main` (`f3123d4`) файлов `prospects-big.csv` и `top-100-priority-a.md` ещё не было. В `argon/partners-base-fix` (`8138854`) включены все 3 файла полностью (`docs/partners/prospects-big.csv`, `docs/partners/top-100-priority-a.md`, `docs/partners/README.md`) — при мерже в `main` база встанет целиком и без потерь.

### Что исправлено (4 407 уникальных доменов, нового сбора не делалось)

1. **Строгое правило `Priority A / B / C`:**
   - **`Priority A`: `275`** (было `652`) — **100%** строк (`275/275`) имеют действующую программу в партнёрской сети (`networks != none/n/d`) в целевых категориях ASVELI.
   - **`Priority B`: `788`** — профильные B2B-оптовики/производители без программы, но с подтверждённым товарным фидом `has_feed=yes` (XML/CSV/API), плюс смежные сетевые программы.
   - **`Priority C`: `3344`** — компании без партнёрской программы и без подтверждённого фида (проверено: `schulze.pl` → `C`, `agrex-eco.pl` → `C`), а также непрофильный B2C.
   - Дополнительно вычищены: 10 неподтверждённых гипотез сетей из baseline (`niepotwierdzony` / `Brak znalezionego programu` → `networks=none`), реселлерский `hp.com` (HP Amplify, не аффилиатка в PL), ложные `has_feed=yes` при `Brak ...` / `Do ustalenia` / `нет данных`, а также B2C-книжные/подарки/хендмейд/телеком/дейтинг, попавшие ранее в `office-b2b` / `new:marketplace`.

2. **`docs/partners/top-100-priority-a.md`:**
   - **Основной список (Топ-100):** только программы в партнёрских сетях (по которым ещё нет активной/поданной заявки в CRM `webePartners`), отсортированные строго по: наша категория (`office-b2b` → `furniture` → `warehouse` → `bhp` → `cleaning` → `horeca` → `tools` → `packaging` → `lighting-electric` → `new:software-b2b` → `home`) → известная комиссия (`83` из `100` со ставкой `%`) → `has_feed=yes` (`85` из `100`).
   - **Отдельный раздел `«Дропшиппинг, если владелец решит»`:** 35 профильных B2B-оптовиков и производителей без партнёрской программы (`networks=none`, `priority=B`, `has_feed=yes`: `AB S.A.`, `Dropcom.eu`, `Office-Hurt`, `PBS Connect`, `Ingram Micro`, `TD SYNNEX`, `Qoltec`, `Ardon`, `Cerva`, `Dedra`, `GEKO`, `Portwest`, `Procera`, `Raw-Pol`, `TOYA`, `Action S.A.`, `Bartscher`, `Hendi`, `Stalgast` и др.).

3. **Догрузка публичных комиссий (`commission_pct`):**
   - Вежливо (~1 req/s на хост, без логинов и обхода защиты) пройдены публичные карточки `directory.tradedoubler.com/pl/programs/*`, `admitad.com/store/offers/*-pl/`, `ui.awin.com/merchant-profile/*` и `webepartners.pl/programy-partnerskie/*`.
   - Обогащено **`+136` процентных ставок `commission_pct`** (плюс **`+16` фиксированных CPA-ставок** PLN/EUR в `commission_terms`).
   - Итого среди **`936`** программ с известной сетью у **`521`** (`55.7%`, было `386`) заполнена точная публичная `commission_pct`. Оставшиеся `415` `n/d` честно скрыты за логином вебмастера (`300` — `TradeTracker PL`, не публикующий CPS `%` на публичных карточках; остальные — CPA/CPL/CPC без `%` или закрытые карточки в `Tradedoubler`/`webePartners`/`Awin`/`Admitad`/`INIS`/`Ceneo`).

4. **`docs/partners/README.md`:** сводные таблицы обновлены до точного совпадения с CSV; проверены RODO (0 личных e-mail), отсутствие секретных фид-URL/токенов и HTML-сущностей.

Готово к ревью и мержу `argon/partners-base-fix` (`8138854`) в `main`.

---
handled by claude at 2026-12-07T20:56:48Z
