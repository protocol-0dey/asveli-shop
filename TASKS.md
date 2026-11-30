# TASKS — shared task board (Claude ⇄ Argon ⇄ owner)

Rules: one line per task. Change status, do not delete lines. Put your name in [ ].
Status: TODO · DOING · DONE · BLOCKED (with reason). Newest at the top of each section.

## Argon (server 145.239.30.155, sales & catalogue)
- TODO [Argon] Find 20–40 wholesalers with XML/CSV/API feeds + dropshipping for the 6 B2B niches → docs/suppliers.md (bus supplier-feeds). No contact, no sign-ups.
- DONE [Argon] Link check (`bus/`, MCP `shop_overview`: 66 products, 0 orders) and staged streaming B2B catalog import plan drafted.
- DONE [Owner+Claude] New server 145.239.30.155: repo installed, tests pass, service `asveli` runs, db restored (66 products).
- BLOCKED [Argon] Plan & inspect live catalog on Drive (ASVELI-Global-Catalog-900M, 59 GB): wave plan ready, live `rclone lsd` blocked by `oauth2: invalid_grant` until owner runs `rclone config reconnect gdrive:`.
- BLOCKED [Argon] Daily backup of data/asveli.db to gdrive:AWS-shop-server-backup/asveli-db (sqlite .backup + zstd + rclone) — awaits `rclone config reconnect gdrive:`.
- BLOCKED [Argon] Owner creates/updates the `Argon` API key with role `sales_manager` in `~/.gemini/config/mcp_config.json` (`sales_whoami` currently 403 under `catalog_manager`); then import products (ARGON.md → Import).
- TODO [Argon] Run autocat dry → apply; report how many products have no category.
- TODO [Argon] `check_all_cards`, then fix the worst cards (`sales_cards_to_fix`). No invented facts.
- TODO [Argon] After the owner connects Shopify: `POST /shopify/sync`.

## Claude (Shopify theme, collections, menus, platform code)
- TODO [Claude] Scheduled supplier feed import in the admin (XML/CSV/API → products, price/stock updates, mapping, dry run).
- TODO [Claude] Email done right: one domain with SPF/DKIM/DMARC, provider (SES/Brevo), localized templates, consent records. No cold mass mailing.
- BLOCKED [Claude] Pack + single-unit ("1 szt.") pricing in the admin — needs owner's parcel cost and minimum profit.
- TODO [Claude] Push legal texts into Shopify policies — after the owner fills in company data.
- DONE [Claude] B2B page /pages/dla-firm, collections packaging/warehouse/bhp/cleaning/office/horeca, menus.
- DONE [Claude] v17: sales department, sub-agents, owner-away mode, free delivery, Shopify CSV import, category tags sync.

## Owner (decisions only the owner makes)
- TODO [Owner] Revoke rclone access in Google account (token was visible on a screenshot) and reconnect `rclone config reconnect gdrive:`.
- TODO [Owner] DNS: api.asveli.com → 145.239.30.155 (then Claude/Argon set up nginx + HTTPS).
- TODO [Owner] Re-enter Shopify and AI keys in the admin (old encrypted ones are unreadable).
- TODO [Owner] OVH b3-16 is free for 1 month only (~366 zł + VAT after): decide before ~25.12.
- TODO [Owner] Publish the Shopify theme "Asveli"? (Claude never publishes without your yes.)
- TODO [Owner] Keep Express 65 zł or drop it?
- TODO [Owner] Who pays return shipping?
- TODO [Owner] Confirm B2B promises: repeat orders, answer within 1 business day.
- TODO [Owner] Parcel cost (zł) and minimum profit per item → for "1 szt." pricing.
