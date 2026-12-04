# Changelog

## 1.21.1 — 2026-12-04

- New accounts are closed ahead of the January 4, 2027 shutdown: signing in with a Google account that has no Droidex account yet now shows "New accounts are closed" (English and French) instead of creating one. Existing accounts sign in and sync as before. Self-hosters can reopen sign-ups by reverting the `1764800000_close_signups` migration.

## 1.21.0 — 2026-12-04

- Closing notice: Droidex will close on January 4, 2027. A banner on the tracker and on every content page (English and French) announces the date and invites players to keep a copy of their registry with ⇩ Export. Online accounts and their saves will be deleted on that date. Everything keeps working normally until then.

## 1.20.1 — 2026-09-29

- `/fr` and `/fr/` no longer answer 403 (a folder without its own page): they redirect permanently to the tracker in French. The tracker now accepts `?lang=fr` or `?lang=en` in its address, applies it as an explicit language choice (remembered like the language selector) and removes it from the address bar.

## 1.20.0 — 2026-09-29

- Kyber update (game patch v1.32, September 26): Kyber becomes the eighth variant, above Stellar, with its KYB pill and colour on every card. Rebirths 36 to 40 are added to all five cycles (1.19Qa to 15Qa credits), each asking for three Kyber-tier droids. The unified counter follows the game at x/673 (83 droids × 8 variants + 9 Iconics). Existing registries gain the Kyber slot automatically. Kyber income is documented for about half the droids; Kyber costs are not documented yet and show as "—".
- Fusion droids: income updated to the values raised by game patch v1.31 (September 18, about +50%). The main data source now lists them and takes precedence over the wiki, which had kept the old figures; their perks follow the main source wording like every other droid.
- FAQ (English and French): new entry on the Kyber variant; the Galactic sources entry notes that the Galactic timer was removed in v1.32 (Galactic and Stellar Legendaries now come from Daily Quests); counts and rebirth ranges updated across the content pages, llms.txt and the README.
- Fixed the daily data-watch pipeline, blocked since September 27: the generator did not know the Kyber tier. Value-list columns are now located by their header, so the next tier will not break it again. The rebirth cross-check against the wiki also understands the Stellar and Kyber tiers and two spelling differences.

## 1.19.1 — 2026-09-15

- Game data: the four Protocol droids (SA-5, LOM, PZ, TDA) now carry their income per variant and Beskar cost from the main source, which also spells their companion perk as a multiplier ("12.0 credit mult" up to "18.0 credit mult"); cards show income and cost like any other droid. Their other variant costs are still undocumented and show as "—".
- FAQ, llms.txt: Protocol entry updated accordingly.
- Tests: the Protocol section no longer freezes source values; the "perk only" card layout for droids without documented income is covered by a synthetic droid.

## 1.19.0 — 2026-09-14

- Protocol update (game patch v1.30, September 12): a fourth droid class, Protocol, joins Worker, Astromech and Battle — new filter with live count and class icon — with its four droids SA-5 (Rare), LOM (Epic), PZ (Legendary) and TDA (Mythic), obtained only from World Mission Crates, companion perk Credit Multiplier scaled by rarity. C-3PO is now a Protocol droid. The unified counter follows the game: x/590 across seven variants (83 droids with variants + 9 Iconics); the Flawless counter spans the 83 variant droids. Their income and costs are not documented by any community source yet and show as "—" until they are.
- FAQ: new entry on Protocol droids (English and French); Flawless odds now include the Stellar tier (1 in 50).
- Game data: WHL-EX's Galactic cost (6.5M) filled in — the generator now falls back to a droid's own wiki page when the wiki's Droidex table leaves a cell empty, still under the fixed-multiple guard.

## 1.18.1 — 2026-09-14

- Audience measurement served first-party: the Umami script and its beacon now go through the site's own domain (`/u/`, proxied by nginx to the Umami container, target configurable with `UMAMI_UPSTREAM`), so ad blockers no longer discard those visits and the Content-Security-Policy is back to strict `'self'` with no third-party request. Without an Umami upstream (local compose, self-hosting without analytics) the path answers 502 and nothing else is affected.

## 1.18.0 — 2026-09-14

- Anonymous audience measurement: every public page (tracker, content pages in English and French) now loads a self-hosted Umami script — cookieless, no personal data (IP hashed with a daily salt), so no consent banner. The FAQ, the home page text, llms.txt and the README describe it; the Content-Security-Policy allows the Umami origin. Self-hosters can remove the tag or point it to their own instance (see README).

## 1.17.1 — 2026-09-13

- Game data: R9's Stellar income is now documented by the main source (the last missing Stellar value), D-O's companion perk follows the main source wording ("50% Fusion Time"), and rebirth 21 gains its unlock note (Battle Slot).
- Fixed the daily data-watch pipeline, blocked since September 5: the source now prints incomes in millions ("1.05M/s") and lists D-O under the spelling "D-0", both of which the generator refused.

## 1.17.0 — 2026-09-01

- Droid Fusion update (game patch v1.27, August 22): the 17 fusion-exclusive droids — WHL-EX, ZRO-TEC, BTL-R, N-UL, SCRP-R, ARM-CORE, OPT-AR, RO-TOR, FUS-3, QIK-BIT, ORB-XL, RIV-3T, LUG-G, LOW-MO, AXI-POD, SRV-O, X-ONK — join the tracker with income, per-variant costs and the exact three-droid fusion recipe shown on each card (⚗). Their stats come from the dedicated wiki (they are absent from our main data source) under the same fixed-multiple and monotonic-income guards, with a fallback to the last published values if the wiki is unreachable.
- D-O, the 9th Iconic droid (D-O event, game patch v1.28, August 29): owned/in-base toggles like the other Iconics, perk "Half Fusion Time".
- The unified counter follows the game: x/562 across all seven variants (79 droids with variants + 9 Iconics); the Flawless counter now spans the 79 variant droids. Content pages, About, noscript, llms.txt and README updated, and a new FAQ entry explains fusion recipes, variant inheritance and the D-O event.

## 1.16.6 — 2026-09-01

- Game data: distinct Rainbow variant costs for all 62 standard droids — the dedicated wiki previously mirrored the Beskar cost in the Rainbow column and now documents the real values (a consistent 0.75× Beskar across every rarity, accepted by the fixed-multiple guard). Value list pages updated accordingly.
- Fixed the daily data-watch pipeline, blocked since August 27 by a test expectation pinned to the old Rainbow cost row.

## 1.16.5 — 2026-08-21

- Game data: Stellar income values completed for 61 of the 62 standard droids — tycoon-tools filled in the missing tiers overnight (30 documented at the Stellar release, 61 now). The last gap, R9, is a source-side typo ("1/s") held back by the income sanity check until it is fixed upstream.

## 1.16.4 — 2026-08-21

- Internal linking: every content page gains an in-content "going further" block with descriptive anchors to its sibling pages and to the tracker — editorial links rather than template chrome, worded differently on each page, in English and French. Template links (logo, nav, CTA) are heavily discounted by search engines; in-content descriptive anchors are the ones that transfer relevance.

## 1.16.3 — 2026-08-20

- SEO hygiene: every meta description trimmed to 160 characters or less (seven of the nine pages exceeded the length search engines actually display — flagged by Bing's URL inspection), keywords front-loaded, English and French.

## 1.16.2 — 2026-08-20

- The collection bonus counter now shows the total alongside the count — "61/70 distinct · bonus +61%" — so the remaining distinct droids are visible at a glance, like on every other counter.

## 1.16.1 — 2026-08-20

- Unified main counter: the in-game Droidex screen now counts all seven variants in one total (x/442, verified in game on the Stellar build) — the tracker follows suit, so Galactic and Stellar copies now count toward the main progress instead of a separate counter.
- The header's secondary counter becomes the Flawless counter — "✦ x/62 (×0.0x)" with its income multiplier — mirroring the second counter the game itself displays on the Droidex screen.
- Content pages, About, noscript, llms.txt and README aligned with the unified counting.

## 1.16.0 — 2026-08-20

- Stellar variant (game update of August 15, 2026, patch v1.26): every standard droid gains a 7th tier above Galactic — new tap-through column with its own lamp color, `STL` requirement badges, and a "Stellar x/62" counter replacing the Galactic one in the header. Existing registries are migrated automatically (7-slot padding).
- Rebirths 31-35 and a fifth cycle: the rebirth selector now goes to 35 (credit costs 150T to 778T), the cycle selector to 5, and the Super Rebirth button loops 5 → 1. Rebirth 31 is the first level to require Stellar-tier droids. Requirements across all five cycles were rebalanced by the patch and re-imported in full.
- New Iconic droid: Chopper (C1-10P, Astromech, "+50% Crit Chance & Damage"), the 8th Iconic — the main counter becomes /318.
- Value list: seventh income and cost columns (Stellar), costs cross-checked against the dedicated wiki under the same fixed-multiple guard; a new income sanity check discards source typos (a variant income can never be lower than the tier below it).
- Content pages, FAQ (new Stellar entry), About block and llms.txt updated to 70 droids, 442 variants, 7 tiers, 35 levels × 5 cycles, in English and French.
- Data watch: the daily check had been red since August 7 (a source-side rename to "B-U4D"); aliases added, pipeline green again.

## 1.15.1 — 2026-08-06

- Value list: B1 Battle's Gold cost (16K) fills the one cell that was missing — the dedicated wiki now publishes it, and it matches the ×4 multiple its rarity commands.
- Watch: the daily pipeline survived its first source restructuring. The dedicated wiki renamed its Droiddex page and rebuilt its Rebirths page in early August; the cost cross-check now follows page renames (and spelling changes like B-U4D), treats an empty parse as an outage — keeping the published values — and never drops an already-validated cost for a new wiki value that fails the multiple check. The rebirth comparator reads the wiki's new one-table-per-cycle layout, which now documents all 4 cycles: 120 requirements cross-checked daily against `data.js`, up from 10.

## 1.15.0 — 2026-08-02

- Home: new visible "About Droidex" section — a static, indexable description of the tracker (69 droids, 317 variants, the 6 tiers up to Galactic, the 30 rebirth levels across 4 cycles, Flawless odds) with links to the four content pages, in English and French. Until now the home page was an app shell whose only indexable text lived in the `noscript` block; Google's page-by-page index pruning of late July (7 of our 9 URLs dropped as "Crawled — currently not indexed") made the cost of that thinness plain.
- Content pages: the automatic English→French redirect based on the browser language is gone. A French-speaking browser without a stored preference now gets a dismissible suggestion banner instead; the automatic redirect only remains for an explicitly saved language choice. Google's guidelines recommend suggesting rather than redirecting on locale, and during an index-pruning episode every ambiguous signal counts.

## 1.14.0 — 2026-08-02

- SEO: rewritten titles and meta descriptions for the rebirth requirements page (now naming cycles 2-4 and the Super Rebirth explicitly) and the FAQ (now leading with Flawless odds and Galactic droids). Home page description finally mentions the Galactic variant, the 4 cycles and the 317 variants.
- SEO: structured data now carries `sameAs` links to the GitHub repository and the X account, on the app and on every content page. Several third-party sites now use the name "Droidex"; this anchors the entity to its original home.
- Watch: new `wiki-backlinks` signal source — the exact list of wiki articles linking to droidex.nackz.dev, via the MediaWiki `exturlusage` API (which bypasses the Cloudflare challenge in front of Fandom's HTML). If wiki moderation ever removes a link, the daily signal job raises an issue.

## 1.13.0 — 2026-07-29

- Value list: every rarity now has **two tables — income per variant and cost per variant**. The cost of a droid at Gold, Diamond, Rainbow, Beskar or Galactic was published nowhere, on any site; players looking up what a Diamond copy costs had no answer.
- Game data: `site/data.js` gains a `cost` array (one credit cost per variant, same order as `inc`) for the 62 standard droids. Our main source only publishes the Beskar cost, so the rest is cross-checked from the dedicated wiki, value by value: a cost is only published when its ratio to the Beskar cost matches the fixed multiple its rarity commands. The Beskar column always comes from our main source.
- The 2% tolerance was set from the real spread: 364 of 371 values sit within 0.5% of their rarity's multiple, two at 1.27% (both sources round to three digits), then nothing until 3.2% — where the two sources genuinely disagree (Gold cost of B2-RP and Cyclo-Grav, apparently swapped somewhere upstream). Those two cells show "—" rather than a number we cannot vouch for.

## 1.12.1 — 2026-07-29

- Value list: the Beskar cost column is gone. Galactic became the top variant tier in mid-July, so the cost that matters is the Galactic one — showing both made the table needlessly wide.
- Value list: rows now all have the same height. Only the perk column ever wrapped, which made its rows twice as tall as the rest; the table scrolls inside its own frame, so nothing is lost.

## 1.12.0 — 2026-07-29

- Value list: new **Galactic cost** column, next to the Beskar cost. Galactic became the top variant tier in mid-July, so "Beskar cost" was no longer the cost of a fully upgraded droid. No other value list publishes this figure.
- Game data: `site/data.js` gains a `galCost` field for all 62 standard droids. Our main source (tycoon-tools) stops at the Beskar cost, so this single field is cross-checked from the dedicated wiki — and only published when it matches the fixed multiple of the Beskar cost that its rarity commands (×1.25 Common and Rare, ×2.4 Epic, ×6 Legendary, ×5.875 Mythic), since that wiki's tables are hand-written. If the wiki is unreachable, the costs already published are kept rather than wiped.

## 1.11.0 — 2026-07-29

- FAQ: the Flawless entry now carries the complete odds table, including the Galactic tier (1 in 1000 at Basic down to 1 in 75 at Galactic), the Flawless Charm and event multipliers, the per-droid income bonus and the 51-droid milestone, and the fact that odds depend on the variant rather than the droid's rarity.
- FAQ: new entry on how to obtain Galactic droids — Sandcrawler Galactic timer, Fishing, the dedicated Galactic Astromech Missions added with the Cantina Shop update, and Upgrade Chips.
- Watch: the dedicated wiki's rebirth requirements are now cross-checked against `site/data.js` on every run. Unlike the other sources, this one reports actual disagreements — a level documented upstream but missing from our data, a changed requirement or credit cost — instead of merely noticing that a page was edited. First run: 39 requirements cross-checked, no divergence.
- Watch: each day's signals now open their own dated issue. They used to be appended as comments to whichever signal issue was still open, which is how the v1.23 release and a +234% CCU spike went unnoticed for several days.

## 1.10.1 — 2026-07-29

- Fixed a broken placeholder in the data generator that leaked an uninterpolated `{max(rebirths[1])}` into the header comment of the generated `site/data.js`.
- Value list and FAQ pages no longer claim Galactic income values are undocumented: they are now listed for all 62 standard droids, and the pages explain that the remaining "—" cells are perks. Game data re-checked against tycoon-tools (no change).

## 1.10.0 — 2026-07-28

- Game data refreshed from tycoon-tools: rebirth levels 29 and 30 added to all four cycles (up to 100T credits), including their required droids and variants.
- Galactic income values added for the remaining standard droids; value lists and rebirth requirement pages regenerated.

## 1.9.3 — 2026-07-21

- Sync status wording, final: "Registry updated" / « Registre mis à jour » — naming the source (account, server) only confused users; what matters is that the screen just refreshed with the latest version.

## 1.9.2 — 2026-07-21

- Sync status wording: "Registry updated from your Google account" / « Registre mis à jour depuis votre compte Google » — "account" alone was ambiguous, Google is the vocabulary users actually know from the sign-in button.

## 1.9.1 — 2026-07-21

- Sync status copy simplified: when the account backup replaces the device's registry, the bar now just says "Registry updated from your account" (no timestamps, no jargon); when the device wins, nothing special is shown — it's just normal syncing. The safety copy and timestamps still work behind the scenes.

## 1.9.0 — 2026-07-21

Sync overhaul — no more conflict dialog:

- **Every save is timestamped** (`savedAt` on each local write).
- **Freshness wins automatically**: when the device and the account backup diverge, the most recent one is applied — no question asked. Pre-1.9 server backups fall back to the PocketBase `updated` time; a local state with no timestamp defers to the account.
- **Nothing is lost silently**: the replaced version is kept on the device (`droidex-rescue` key) as a safety copy, and the status bar says what happened and when.
- **Anti-clobber guard**: before pushing, a device checks whether the account backup changed since its last sync (another device passed by) — if so it reconciles by freshness instead of blindly overwriting. This closes the incident where a stale device rolled back the account.

## 1.8.1 — 2026-07-21

- **Sync fix**: the account-conflict dialog no longer reappears on every page load after a data-format migration. The local/server comparison now normalizes both sides through the same migrations (boolean legacy states, CB-23 reclassification, the v1.5.0 six-variant padding) before comparing — a pre-Galactic server backup is recognized as identical to its migrated local counterpart. Real conflicts are still detected.

## 1.8.0 — 2026-07-21

- **French versions of all four content pages** under `/fr/` (value list, rebirth requirements, live stats, FAQ) — fully translated, generated from the same data, cross-linked with `hreflang` tags (x-default: English). Sitemap now lists 9 URLs.
- **Language detection like the app**: first visit with a French browser on an English content page redirects to the French version; the EN/FR selector in the page header persists the explicit choice in the same key as the tracker, so the app and the content pages always agree. No redirect ever happens from the French pages (crawler-safe).
- Stats page dynamic texts (months, day-over-day delta) follow the page language.

## 1.7.1 — 2026-07-21

- SEO content pages now ship Open Graph + Twitter card tags (`summary_large_image`): generic Droidex card for value list / rebirths / FAQ, and a dedicated `/stats/` image (KPI tiles + the Galactic-update CCU spike) so shared links render a proper preview on X/Discord.

## 1.7.0 — 2026-07-21

- **New public page `/stats/`** — Droid Tycoon live player count and daily statistics: KPI tiles (in game right now, peak CCU with day-over-day delta, unique players, plays, average session, D1/D7 retention), two interactive SVG charts (peak CCU and plays per day, crosshair + tooltip) and a day-by-day table. Official Epic Ecosystem API data, hydrated in the browser, with a static SEO-crawlable snapshot baked in at build time.
- Daily metrics archive (`data/metrics/`, cron job): Epic only keeps a rolling 7-day window, Droidex now archives the official daily values forever — the week of the Galactic patch (peak CCU 21.5K → 49.4K) was captured just in time.
- Watch: CCU anomaly signal (yesterday's peak vs archive average, ±40%) feeding the gamedata-signal issue.

## 1.6.0 — 2026-07-21

- **Live player counter** in the header ("● 12.5K in game"): concurrent players on the Star Wars Droid Tycoon island, straight from Epic's official, public Ecosystem API (10-minute buckets, refreshed every 5 minutes). Hidden gracefully when offline or if the API is unreachable — no error, no tracking, no key required.

## 1.5.1 — 2026-07-21

SEO follow-up for the Galactic update (new searches expected):

- Dedicated FAQ entry "What is the Galactic variant and how does it work?" (separate x/62 counter, RB28 requirement, hourly spawn per community sources, partial income data)
- Value list and rebirth pages: intros explicitly mention the mid-July 2026 Galactic update and the RB28 Galactic requirement
- llms.txt: dedicated Galactic bullet (tier above Beskar, x/62 counter, RB·GLC badges, "—" for undocumented incomes)
- README screenshots regenerated with Galactic (GLC) cells visible

## 1.5.0 — 2026-07-21

Game update (Galactic variant):

- New **Galactic** variant (6th tier, above Beskar) on every standard droid: tappable GLC cell (owned / in base), `RB·GLC` requirement badges
- Rebirth level **28** in all 4 cycles (45T; cycle 1: Galactic Proto-Roller + Rainbow MO-TRAK + Beskar DRFT-R)
- Main counter unchanged (**/317**, matching the in-game Droidex screen); new **Galactic x/62** counter next to the collection bonus
- Value list with 6 income columns (Galactic incomes still partial in community sources: "—" when undocumented); SEO pages regenerated
- Automatic save migration (variant arrays padded to 6); Super Rebirth covers the Galactic tier (in base → owned)
- Data generator: BB-8/C-3P0 aliases (new tycoon-tools spellings), C-3PO perk observed in-game preserved

## 1.4.5 — 2026-07-18

- The "in base" house icon no longer resizes the variant cell: it now sits as a small badge in the cell's top-right corner instead of stacking as a third row between the lamp and the label

## 1.4.4 — 2026-07-18

- The crawlable noscript fallback and llms.txt now describe the tracker's differentiating features: per-droid wishlist and Flawless tracking, name search, filters with live counts, rarity/income sorting, live collection counter, English+French interface, JSON export/import and optional Google sync — AI-generated tool comparisons were crediting competitors with features Droidex already has, simply because our indexed text never mentioned them

## 1.4.3 — 2026-07-18

- The tap-cycle help now stays open through the learning phase and closes itself once you own 30 distinct droids (or when dismissed via the "i" pastille) — closing it at the first tap was defeating its purpose

## 1.4.2 — 2026-07-18

- The tap-cycle help now opens automatically on first visit (empty registry) and stays away once dismissed — a corner "i" pastille alone was never going to be discovered

## 1.4.1 — 2026-07-18

- The "i" hint pastille is now tappable: on touch devices the tap-cycle help (1 tap = owned · 2 taps = in base · 3 taps = clear) opens as a small panel under the search bar — it was hover-only since the redesign

## 1.4.0 — 2026-07-18

- **SEO/discoverability**: keyword page title, real Open Graph images (1200×630 + square), ~300-word crawlable noscript fallback
- **Three static content pages generated from the game data** (auto-refreshed by the scheduled data watch): [value list](https://droidex.nackz.dev/value-list/), [rebirth requirements](https://droidex.nackz.dev/rebirth-requirements/), [FAQ](https://droidex.nackz.dev/faq/) — English, no JS, Nocturne-styled, linked from the app footer
- Sitemap now lists the 4 pages with data-driven lastmod; llms.txt links the new pages

## 1.3.2 — 2026-07-18

- C-3PO perk filled in from in-game observation: **+25% workers** (still absent from community sources)

## 1.3.1 — 2026-07-18

- "Delete my account" button now uses the HUD button style with a red danger hover (it rendered in the body font inside the sync bar)

## 1.3.0 — 2026-07-18

- **Nocturne redesign** — full visual overhaul from the Claude Design handoff (dark futuristic HUD): Chakra Petch + IBM Plex Sans (self-hosted), purple accent palette, bracket-framed target panel, scanline textures, desktop sidebar layout (≥980px)
- Segmented progress bar with `012/317`-style counter; per-filter counts; animated "✓ Rebirth ready" badge; class icons and credit icons on cards; colored tier lamps (`BAS/GLD/DIA/RBW/BSK`)
- Requirement badge format is now `RB10·GLD` (semantics unchanged); flawless toggle glyph is now ✦
- Fixed stale copy: rebirth count corrected to 27 levels × 4 cycles in page metadata and llms.txt

## 1.2.5 — 2026-07-17

- **C-3PO added as the 7th Iconic** (seen in the in-game Nova crystal shop; not yet on community sources, class/perk to confirm) — 69 droids / 317 variants tracked
- **Super Rebirth button** next to the cycle selector: applies the in-game reset semantics in one tap — in-base variants drop back to "owned (Droidex)", Iconic droids leave the base (unlock kept, buy-back at the Nova shop), targeted rebirth returns to 1 and the targeted cycle advances (4 loops back to 1); Flawless and wishlist untouched

## 1.2.4 — 2026-07-11

- Replaced the 🏠 emoji for the "in base" state with a monochrome house icon that takes the variant's colour (fits the dark theme instead of clashing)
- Filter chips now wrap onto multiple lines on desktop (pointer devices) instead of only being scrollable, so no filter is hidden on a computer

## 1.2.3 — 2026-07-11

### Security

- **PocketBase users collection hardened** (migration `deploy/pb_migrations/1752000000_harden_users.js`): direct email/password sign-up is closed (`createRule` restricted to the OAuth2 context) and password login is disabled — the tracker is Google-only. Fixes the default PocketBase behaviour that left public account creation open. OAuth2 sign-in still creates new accounts normally.
- **HTTP security headers** on every response (Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
- **Game-data generator** (`tools/update-gamedata.py`) now allow-lists the characters of any string coming from the remote source before writing it into `data.js`, so a compromised/altered source page cannot inject JavaScript.

## 1.2.2 — 2026-07-11

- Legend line explaining the ★ (wishlist) and ✨ (Flawless) toggles, plus hover tooltips

## 1.2.1 — 2026-07-11

- Header now references Fortnite: "Fortnite · Star Wars: Droid Tycoon"

## 1.2.0 — 2026-07-11

- **Game data overhaul** (cross-checked against tycoon-tools; cycle-1 requirements matched 23/23 of our play-validated data):
  - Rebirths extended to **27 levels across the 4 super-rebirth cycles**, with per-cycle requirements and credits up to 32T; cycle selector added
  - Slot unlocks shown in the rebirth panel (cycle 1)
  - Reclassifications: CB-23 → Iconic (existing progress migrates automatically), Proto-Roller → Legendary, DRFT-R → Astromech, DJ R-3X → Worker
- **Value data**: income per second at all 5 tiers, Beskar upgrade cost and passive perk on every card; "sort by income" mode
- **Flawless ✨** and **wishlist ★** toggles per droid, with a Wishlist filter
- **Collection bonus counter** (+1% income per distinct droid owned)
- App version displayed in the footer; single-source version drives the offline cache

## 1.1.0 — 2026-07-11

- English by default with in-app EN/FR language switcher (French preselected for French-speaking browsers on first visit)
- Optional cross-device sync via Google sign-in (PocketBase), with account deletion
- SEO and AI discoverability: JSON-LD, sitemap, robots.txt, llms.txt
- README screenshots generated headless (Playwright)

## 1.0.0 — 2026-07-11

- Initial public release: per-variant tracking (3 states), rebirth panel, requirement badges, Keep tag, filters and search, JSON export/import, installable offline PWA, Tatooine dark theme
