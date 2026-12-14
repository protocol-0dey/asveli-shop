# TASKS — shared task board (Claude ⇄ Argon ⇄ owner)

Rules: one line per task. Change status, do not delete lines. Put your name in [ ].
Status: TODO · DOING · DONE · BLOCKED (with reason). Newest at the top of each section.

## Argon (server 145.239.30.155, sales & catalogue)
- DONE 2026-12-14 [Argon] Fixed silent cron failure in `ops/backup-db-daily.sh` (`$USER` unbound under `set -u` in cron) and uploaded verified DB backup `asveli-2026-12-14_0643.db.zst` (`53.4 MB`, `64 252` products, MD5 ok) to Google Drive.
- DONE 2026-12-14 [Argon] Audited webePartners & store status: 7 newly approved programs with live XML feeds (`55 042` offers: MARAT 44 401, TopBuy.eu 5014, Dekorujsciany 2244, SpiroPrint 1987, Deco-Wall 814, Aluramy 539, BOTANIC 43; eTOMNAR/Kursy Zdalne still HTTP 503; RAJAPACK pending); flagged active `guard.maintenance=true` (`price_crash` on affiliate feeds) awaiting owner reset.
- BLOCKED [Argon] `ops/theme-snapshot.sh` (bus `20261201-231235-claude-theme-snapshots`): `~/.asveli-theme.env` still holds a 4-char placeholder instead of `shptka_…` Theme Access token.
- DONE [Argon] Big partner base: >=3500 unique companies (affiliate programs in all PL networks + shops/manufacturers in our categories) -> `docs/partners/prospects-big.csv` on `argon/partners-base` (4407 companies, A=275, top-100 merged 2026-12-07). Public sources only, no contact, no personal data. Bus `20261206-231649-claude-partners-base-3500`.
- DONE [Argon] Public HTTPS (`api.asveli.com` → `145.239.30.155`), Google Search Console SEO audit (`sc-domain:asveli.com`), and `mail_identities` deploy (`148 pass / 0 fail`).
- DONE [Argon] Checked webePartners `GetPrograms`/`GetFeeds` (`id=3`), created `supplier_feeds id=2` for approved `tuszmarkt.pl` (`10 645` XML items, `prices_are_net=0`, `active=false`, `dry_run` 0 errors), and added 22 new B2B XML candidates to `docs/affiliate-programs.md` (`argon/affiliate-candidates-20`).
- DONE [Argon] Deployed `acaa25f` (`149 pass / 0 fail`), cleared all `858` Shopify `productOptions` errors via `POST /shopify/sync` (`4632/4632` linked, `errors: 0`, `running: null`), and exported `4495` in-stock `tuszmarkt.pl` GIDs (`4500` `state=ok` minus `5` `qty=0`) to `docs/publish-queue/tuszmarkt-1.txt` (`argon/tuszmarkt-ids`); `supplier_feeds id=2` stays active (`500/6h`), `webePartners` check: `RAJAPACK`/`eTOMNAR`/`Ameco` `rel=1`, `biurowe-szkolne.pl` `rel=2`. Was: Import `tuszmarkt.pl` (`supplier_feeds id=2` `run_now`); monitor `GetFeeds` approvals.
- TODO [Argon] When the owner sends an affiliate feed URL (e.g. Rajapack): do NOT import yet; send URL and feed format to Claude until affiliate-product import mode is merged.
- DONE [Argon] Research 30+ B2B affiliate store programs in 6 niches (Webepartners, TradeTracker, Convertiser, Awin, Ceneo Partners, Admitad) → `docs/affiliate-programs.md` (48 programs in `argon/affiliate-programs`), Polish site pitch sent to owner (`affiliate-pitch`).
- DONE [Argon] Deploy `main` (`70bc94b`): `npm ci && npm test` (`142 pass / 0 fail / 2 skipped`), restarted `asveli.service` (`active`, `/api/health` ok).
- DONE [Argon] Find 20–40 wholesalers with XML/CSV/API feeds + dropshipping for the 6 B2B niches → docs/suppliers.md (39 wholesalers + 6 aggregators/standards in `argon/suppliers`, bus supplier-feeds). No contact, no sign-ups.
- DONE [Argon] Link check (`bus/`, MCP `shop_overview`: 66 products, 0 orders) and staged streaming B2B catalog import plan drafted.
- DONE [Owner+Claude] New server 145.239.30.155: repo installed, tests pass, service `asveli` runs, db restored (66 products).
- DONE [Argon] Plan & inspect live catalog on Drive (ASVELI-Global-Catalog-900M, 59 GB): inspected `EU` (15.16 GiB), `VERIFIED_EAN_GLOBAL` (0.28 GiB), `FULL_SPECS_CATALOG` (9.58 GiB) via streaming; `catalog-recon` report sent to Claude, awaiting go-ahead before admin import.
- DONE [Argon] Daily backup of data/asveli.db to gdrive:AWS-shop-server-backup/asveli-db (sqlite .backup + zstd + rclone MD5 check; cron `02:15 UTC` active, `asveli-2026-11-30_0726.db.zst` verified).
- DONE [Owner+Argon] Updated MCP key in `~/.gemini/config/mcp_config.json` (`sales_whoami` ok: `api:Antigravity`, role `store_manager`, `owner_away: false`, limits `±15%` / `≤30%`); catalog import from Drive awaits Claude's reply to `catalog-recon`.
- DONE [Argon] Run autocat dry → apply; report how many products have no category (0 without category: all 66 placed — 39 manual + 27 ai).
- DOING [Argon] `check_all_cards`, then fix the worst cards (`sales_cards_to_fix`): `sales_cards_to_fix` checked (`bad: 0, fair: 66, good: 0`), fixed mid-word truncated `seo_description` on all 66/66 draft cards (`146–312` chars); remaining issue on all 66 is `no_photos` (score 75/100), `check_all_cards` awaits real AI provider (`mock`).
- TODO [Argon] After the owner connects Shopify: `POST /shopify/sync`.

## Claude (Shopify theme, collections, menus, platform code)
- DONE 2026-12-06 [Claude] Home hero reworked and published with owner's yes (theme commit e8684b2e): floating labels are links (collections with ≥20 products sorted by count, then brands HP/Epson/Canon/Brother → /collections/vendors), CTA → /collections/office, honest copy, Popular queries + trust g3 text. Empty collections reappear automatically once drafts are published. Before/after: docs/hero-fix-2026-12-06/.
- DONE 2026-12-06 [Claude] Second scale pass (widths 320–1920 = zoom 90–150%; home/collection/long-title product/search/cart/contact/footer), published with owner's yes (theme commit 8399e702): home 2-col layout at 1280–1439 (hero was 528px), hero stretches to column height (300px void under it), collection/search title box min 14rem (h1 was 17px wide at 412), mobile tab labels 11px. Before/after: docs/scale-pass-2026-12-06/. Not checked on a real phone.
- TODO [Owner] Office collection "Best selling" sort shows Sold out products first — decide sort or hide sold out.
- TODO [Owner] After Leifheit/Jan Nowak/2drink drafts go live: widen hero text and fix mobile category icons, header search chips, footer Shop list, SEO home title (still list packaging/BHP/HoReCa).
- DONE 2026-12-05 [Claude] Site audit (docs/site-audit-2026-12-05/README.md), items 1–7 fixed with owner's yes: theme bbce61ce published, empty collections removed from main/catalog menu.
- TODO [Owner] Search & Discovery → Filters: add Availability, Price, Vendor, Product type (no API).
- TODO [Claude] Audit items 8–24 (texts of Delivery/Returns/About, policies, newsletter consent, store email, primary language) — need owner decisions.
- DONE 2026-12-05 [Claude] Mobile layout fixes in theme Asveli (card images overlap, price wrap, iOS input zoom, product header, tap targets), published with owner's yes. Before/after: docs/mobile-fix-2026-12-05/.
- TODO [Owner] Fill /pages/contact (empty page: only the heading).
- DONE 2026-12-04 [Claude] Published tuszmarkt queue (docs/publish-queue/tuszmarkt-1.txt): 4495 products ACTIVE + Online Store (shop now 4557 active), owner's yes 2026-12-04. Tool: ops/publish-queue.js (bulk mutations are blocked in the Shopify MCP).
- DONE 2026-12-05 [Claude] tuszmarkt import finished (feed run created=0). Queue docs/publish-queue/tuszmarkt-2.txt: 6147 in-stock TM drafts (5 qty=0 excluded by Argon), all synced + categorized; published on the owner's yes 2026-12-05 ("Да, публикуй"): published 6147, active 6147, failed 0. Shopify now 10704 active, 76 draft. publish-queue.js: 2×50 publicationUpdate per request (10×50 timed out).
- TODO [Claude] New supplier feeds (Argon task more-suppliers-wave): queue file per program + ops/publish-queue.js. Owner rule (2026-12-04): ask for a yes before EVERY wave, no auto-publish.
- DONE 2026-12-04 [Claude] Shopify sync fix: productSet now always sends productOptions with variants (858 tuszmarkt items were in state=error). main acaa25f — NOT deployed yet (asveli.service restart needed), then POST /shopify/sync.
- DONE [Claude] Supplier feed import (Ceneo XML, IOF 3.0, mapped XML, CSV/CP1250): dry run, schedule, price floor = cost + shipping + min profit, stock sync, sealed feed passwords. See ARGON.md → Supplier feeds.
- TODO [Claude] Feed connectors for REST APIs (Action S.A., AB S.A.) once the owner has accounts.
- DONE [Claude] Mail module (admin → Интеграции → Почта): Brevo (SES later), write-only key, test mail, suppression list via webhook, unsubscribe page + one-click headers, daily cap, privacy-safe log.
- DONE 2026-12-02 Brevo: asveli.com authenticated (brevo-code, DKIM brevo1/2, DMARC p=none), sender ASVELI <orders@asveli.com>, restricted key (transactional) in admin → Почта, reply-to support@asveli.com; test mail sent, webhook URL into Brevo.
- DONE 2026-12-02 Cloudflare Email Routing on asveli.com: catch-all → markialxend2@gmail.com (Google Workspace MX/SPF removed). Mailboxes in English: orders@, support@, partners@, dmarc@.
- TODO [Claude] Mail templates for seller/RFQ notifications and the newsletter once the mail service works.
- BLOCKED [Claude] Pack + single-unit ("1 szt.") pricing in the admin — needs owner's parcel cost and minimum profit.
- TODO [Claude] Push legal texts into Shopify policies — after the owner fills in company data.
- DONE [Claude] B2B page /pages/dla-firm, collections packaging/warehouse/bhp/cleaning/office/horeca, menus.
- DONE [Claude] v17: sales department, sub-agents, owner-away mode, free delivery, Shopify CSV import, category tags sync.

- DONE [Claude] Microsoft Clarity live (project `zp27x0hvuf`, owner yes 2026-12-06): theme `snippets/clarity.liquid` rendered after `content_for_header`, loads only when `Shopify.customerPrivacy.analyticsProcessingAllowed()` or on `visitorConsentCollected`; theme commit 0276767, published. Shopify cookie banner verified on (automated, 27 EU regions incl. Poland).

- TODO [Claude] 2026-12-07: Search Console request indexing for biurka, zestawy-barmanskie, regaly-metalowe (quota hit 2026-12-06 after oprogramowanie-dla-firm, oswietlenie, kawa-i-herbata, szafy-kartotekowe (already indexed), szafy-warsztatowe).
- TODO [Claude] webePartners SubID: public API (swagger v2) has no SubID; /Wydawca/GetOrders returns [] (no sales yet). Check link generator in panel when owner is logged in. Meanwhile Clarity heatmaps show clicks on «Kup u dostawcy» (`data-buy-supplier`).

## Owner (decisions only the owner makes)
- TODO [Owner] Revoke rclone access in Google account (token was visible on a screenshot) and reconnect `rclone config reconnect gdrive:`.
- DONE [Owner+Argon] DNS: api.asveli.com → 145.239.30.155 + nginx, Let's Encrypt HTTPS (`/api/health` 200, `/admin` 404) & ufw (`22/80/443`) active.
- TODO [Owner] Re-enter Shopify and AI keys in the admin (old encrypted ones are unreadable).
- TODO [Owner] OVH b3-16 is free for 1 month only (~366 zł + VAT after): decide before ~25.12.
- TODO [Owner] Publish the Shopify theme "Asveli"? (Claude never publishes without your yes.)
- TODO [Owner] Keep Express 65 zł or drop it?
- TODO [Owner] Who pays return shipping?
- TODO [Owner] Confirm B2B promises: repeat orders, answer within 1 business day.
- TODO [Owner] Parcel cost (zł) and minimum profit per item → for "1 szt." pricing.
- TODO [Argon/owner] Deploy 7495d19 (restart asveli.service), then set supplier_feeds 3,4,5 active=1. Until then they stay off.
- DONE 2026-12-06 [Claude] Published partners-1 (1852 in-stock LH/JN/DK) on owner yes «Да, публикуй»: published 1852, active 1852, failed 0. Shopify now 12 556 active.
- DONE 2026-12-06 [Claude] Delagear (webePartners 13705, 7%, approved) imported: supplier_feeds id=6 (Nokaut XML, copy of feed 4, prefix DG, active=1), 71 drafts, category office-b2b (28), all synced to Shopify (state ok).
- DONE 2026-12-06 [Claude] Published delagear-1 (53 in-stock DG) on owner yes «Да, публикуй»: published 53, active 53, failed 0. Collection fotele-gamingowe (title contains "Fotel Gamingowy") created + published.
- DONE 2026-12-06 [Claude] Google Search Console (sc-domain:asveli.com, already verified): homepage is in the index (the Pages report lags); 9 "noindex" URLs were crawled while the store was password-protected (1 Dec) — "Validate fix" started. Requested indexing for 6 collections (fotele-biurowe-ergonomiczne, fotele-gamingowe, szafy-biurowe-na-dokumenty, szafy-socjalne-ubraniowe, sejfy, suszarki-leifheit). Resubmitted sitemap.xml (was 4 575 URLs on 2 Dec, now 12 600+ products). Next: request indexing for the other 5 collections tomorrow (daily quota ~10), check Performance weekly for queries.
- DONE 2026-12-06 [Claude] webePartners wave 2 (owner yes «Да, подавай все»): 14 applications. Accepted at once: Licencja Pro 20%, Bitdefender 20%, Cup&You 10%, Iluminar 8%, Cafes Guilis 7%. Pending: Crong, PLAUD, Ameco Home, Classbach, TOOLES, Tanie Gadżety, Newell, Stadler Form. Skipped: Kreator Koszulek (bans comparison sites/guides/social, 5% not 10%), RoboJet (closed to our publisher group). Feeds 7–11 imported (1490 drafts, synced, categorized); fix 18933e0 (descriptions cut to 5000) — deploy asked of Argon.
- DONE 2026-12-06 [Claude] Published partners-2 (1447 in-stock CY/BD/CG/LP/IL) on owner yes «Да, публикуй»: published 1447, active 1447, failed 0. Shopify 14 056 active. Collections created+published: oprogramowanie-dla-firm (249), oswietlenie (571), kawa-i-herbata (317).
- DONE 2026-12-07 [Claude] Published partners-3 (CR 883 + KN 1354 + TG 1270 = 3507; stock unknown in CR/TG feeds counted as available, explicit 0 excluded) on owner yes «Да, публикуй»: published 3507, active 3507, failed 0. Merged argon/partners-base-fix (4407 companies, A=275, top-100). webePartners: Pogotowie BHP + eTOMNAR accepted; Diablo, Newell rejected.
- TODO [owner+Claude] Webinars, see docs/marketing/webinary.md: 9 Dec APMA×Awin; 15 Dec 11:00 Trust Luna×Semcore (main); 15 Dec 13:30 Silverbean; 16 Dec Yoast. Owner registers himself, sends notes; Claude extracts free actions.
- DONE 2026-12-08 [Claude] Published home-page SEO theme fix (commits 3faa7a2, 75ac948) on owner yes «Да, выкладывай». Live check: title 'Office furniture, BHP and warehouse supplies | Asveli', new short meta description, H1 start-title with same text, no h2 auth-title/Welcome h2; product titles end ' | Asveli'. Still open: asveli.com/pl 404 (Polish locale not in Markets).
- DONE 2026-12-08 [Claude] On owner yes «Добавить /pl и /ru»: asveli.com web presence got alternate locales pl, ru (webPresenceUpdate). /pl and /ru return 200 with lang, Polish/Russian title+description and hreflang en/pl/ru/x-default. TODO: request indexing of asveli.com/pl/ and key /pl/collections/* in Search Console.
- DONE 2026-12-08 [Claude] Search Console: requested indexing for 9 Polish URLs: /pl, /pl/collections/{fotele-biurowe-ergonomiczne,szafy-biurowe-na-dokumenty,szafy-socjalne-ubraniowe,regaly-metalowe,biurka,fotele-gamingowe,zestawy-barmanskie,sejfy}. Google already sees /pl/sitemap_collections; fotele-gamingowe was crawled the same day.
- DONE 2026-12-08 [Claude] On owner yes «Да, публикуй»: published partners-4-bhp (Pogotowie BHP, 432 digital BHP docs/trainings, cat bhp): published 432, active 432, failed 0. Wave 3: 27 953 products from 12 new feeds (18–29) imported + categorised, syncing to Shopify as drafts; publish needs owner yes.
- DONE 2026-12-09 [Claude] webePartners: accepted TOOLES (5%), Stadler Form (4%), Classbach (8%), PLAUD (8%), Manufaktura Luster (8%); Orllo Energy rejected. Feeds 30–34 (TS/SF/CB/PD/ML) imported: 4580+251+38+9+655 = 5533 drafts, cats tools/home/kitchen/office-tech/home-decor. eTOMNAR + Kursy Zdalne accepted but catalogs still not imported by network. Wave 3 (27 737) publishing on owner yes «да».
- DONE 2026-12-10 [Claude] Published partners-5-wave3 (27 737, explicit 0 stock excluded) on owner yes «да»: published 27737, active 27737, failed 0; live /pl product page 200. Feeds 30–34 pushed to Shopify as drafts (5532 ok, 0 err); queue partners-6-wave3b.txt = 2679 in-stock, dry run ready 2679, awaiting owner yes. Wave 4 shortlist (36) approved by owner, waiting for owner to log in to webePartners panel.
- DONE 2026-12-10 [Claude] Published partners-6-wave3b (TS/SF/CB/PD/ML in-stock 2679) on owner yes «Да, публикуй»: published 2679, active 2679, failed 0; live /pl page 200. Wave 4: 11 accepted (feeds 35–45, 11 814 drafts syncing), 22 pending; Cybercart.pl joined on Awin (owner yes).
