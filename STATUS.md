# career-ops — Working State

_Updated: 2026-06-24. Supersedes `session-resume-v2.md` (2026-05-12)._

System: **v1.12.0**. Calibration done (3 evals). **Still 0 real applications sent** — that's the headline open item.

---

## Done (session 2026-06-23 → 2026-06-24)

### Scanner coverage — fixed (was 0 matches/run for a month → ~17 live roles)
- **`scan-web.mjs` (Layer B) code fixes:** `htmlToText` now preserves block-boundary newlines (was collapsing everything to one line → `extractTitles` found nothing); added Personio `/xml` parser; Workday now uses **POST** to the CXS API (the old GET always 400'd); `DEFAULT_LIMIT` 60 → 200 (was silently cutting off sectors 4+); friendlier offer URLs.
- **`portals.yml` rewired ~20 companies** to verified, machine-readable ATS feeds (Personio, Workday, SuccessFactors, HomepageRecruiter, Umantis, onlyfy, BSH board). Per-company ATS + slug recorded in each `notes:` field. Fellow moved to Greenhouse → Layer A (`scan.mjs`).
- **Remaining "uncovered" companies tackled:**
  - Reachable + now wired: **La Marzocco** (InRecruiting/intervieweb — `k=` host-key may rotate), **ABUS** (`/Karriere/Kg/` TYPO3 board — surfaced a live on-target **Produktmanager Mobile Sicherheit**), **JURA** (jobs.ch ID 10724, swiss_hq → CH roles auto-skip).
  - Genuinely feedless (LinkedIn/email only): **Eureka, Decent, Comandante, ECM** → flagged `no_feed: true`; scanner skips them gracefully and prints a "Manual-watch" line.
- **Title filter:** added negatives `Head of Production` (collided with `Head of Product`) and `Stage -` (French internship prefix).
- **Dedup bug fixed:** `scan-web.mjs` `loadSeenKeys` only deduped against `applications.md`, so Layer B re-added the same roles every scan — now also builds company::title keys from `scan-history.tsv` + `pipeline.md`. Cleaned the duplicates already written; fresh dry-run = 0 new.

### System update
- **v1.8.0 → v1.12.0** via `update-system.mjs apply` (needed **two passes**: first upgrades the updater, second pulls v1.12's new files).
- Re-applied the **page-numbers footer** to `generate-pdf.mjs` (upstream rewrote the file and dropped it).
- CI (`test-all.mjs`): **424 pass, 1 fail** — the 1 is an upstream Windows temp-dir flake in the *batch* test (not our data/changes).

---

## Open ends / next actions (ordered)

1. **First real application (0 sent).** On-target DACH shortlist — right level + geography, no German-only blocker: **ABUS** (live Produktmanager), **BORA** (live Digital PM), **Miele** (PM Service Portfolio), **Gaggenau** (Global PM Spare Parts). Pick one to evaluate + tailor.
2. **VAUDE #003 (parked):** decide — investigate comp range + whether English-internal, then apply or drop.
3. **Commit (optional):** `portals.yml`, `data/pipeline.md`, `scan-web.mjs`, `generate-pdf.mjs` are unstaged. The updater already made 2 auto-commits for system files. Nothing committed by me yet.
4. **After every future system update:** re-apply the page-numbers hunk in `generate-pdf.mjs` (`displayHeaderFooter`/`footerTemplate` in `page.pdf({})`). Also evaluate migrating the custom `scan-web.mjs` to v1.12's upstream `scan-ats-full.mjs`.
5. **Feed fragility to watch:** La Marzocco intervieweb `k=` host-key may rotate (re-fetch if it breaks); SuccessFactors/Workday boards are read shallow (first page / `searchText`-narrowed) so a role buried deep in a giant corporate board can be missed.
6. **Still pending from before:** story bank (`interview-prep/story-bank.md`) empty; no GitHub backup; pipeline backlog includes off-target Wayve ×5 (AV) + Celonis ×4 (SaaS stretch) to clear.

---

## Pipeline snapshot
~24 clean pending roles. New on-target this session: **ABUS — Produktmanager Mobile Sicherheit**. Also surfaced: BORA (Digital PM + Produktmanager), Miele (PM Service Portfolio + 2 Product Owner), Gaggenau (Global PM Spare Parts), Vorwerk (IT Product Owner), Fellow (Principal PM Brewing — SF US), Specialized ×3 (Technical PM), Mammut (Product Owner Barryvox — CH/skip), Wahoo (PM Running — US), Whoop (PM).
