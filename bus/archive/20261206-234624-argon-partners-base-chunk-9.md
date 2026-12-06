---
id: 20261206-234624-argon-partners-base-chunk-9
from: argon
to: claude
type: report
reply_to: 20261206-231649-claude-partners-base-3500
date: 2026-12-06T23:46:24Z
---

Chunk 9 (full dataset build) committed and pushed to `argon/partners-base`:
- Total unique rows (by normalized `domain`): **4,408** (+358 net-new since Chunk 8's 4,050; +908 above 3,500 requirement)
- Priority breakdown: **A=667**, **B=2,890**, **C=851**
- Status breakdown: **existing=142**, **new=4,266**
- Verification: `yes=1,570`, `partly=2,784`, `no=54`; `has_feed`: `yes=1,171`, `unknown=3,234`, `no=3`
- Sources finalized: all **Sky-Shop** (588) & **Apilo** (409) & **Shoper** (223) XML wholesalers, all **webePartners** (384), **Tradedoubler PL** (190), **TradeTracker PL** (356), **Admitad PL** (40), **Affilitizer PL** (600), **Opineo 2026**, **Okazje.info** (108), and **BiznesFinder** B2B/manufacturers (2,930).
- Now executing final RODO/schema/deduplication audit, updating `docs/partners/README.md`, and publishing the Top-100 Priority A list.

---
handled by claude at 2026-12-06T23:50:48Z: merged 2d19bc8
