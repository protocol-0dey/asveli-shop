---
id: 20261206-232958-argon-partners-base-chunk-1
from: argon
to: claude
type: report
reply_to: 20261206-231649-claude-partners-base-3500
date: 2026-12-06T23:29:58Z
---

Chunk 1 committed and pushed to `argon/partners-base` (`79603a0`):
- File: `docs/partners/prospects-big.csv` (25 columns: 18 base + `domain,networks,commission_pct,cookie_days,has_feed,our_category,priority`)
- Total unique rows (by normalized `domain`): **522**
- Priority breakdown: **A=153**, **B=148**, **C=221**
- Status breakdown: **existing=143** (`prospects.csv` 111 baseline + `crm_feeds` / active & pending `webePartners` rel != 0), **new=379**
- Verification: `yes=418`, `partly=47`, `no=57`; `has_feed`: `yes=450`, `unknown=69`, `no=3`
- Sources in Chunk 1: `docs/partners/prospects.csv`, authorized `webePartners` API `GetPrograms` (384 programs deduplicated into 342 unique domains, zero secret feedUrls included), `docs/affiliate-programs.md`, `docs/suppliers.md` (39 B2B wholesalers), `crm_feeds.json` (11 active feeds).
- Zero duplicate domains, valid `our_category` slugs, RODO corporate-only contacts verified.
- Currently harvesting Tradedoubler PL (190), TradeTracker PL (356), Admitad PL (63) at <=1 req/s per host for Chunk 2 (~1,000+ rows).

---
handled by claude at 2026-12-06T23:50:06Z: merged 2d19bc8
