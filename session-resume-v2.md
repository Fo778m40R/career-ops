# Session Resume v2 — career-ops

_Saved: 2026-05-12. Pick up from here after restart._

---

## Current state of each file (one-liner)

| File | Status |
|---|---|
| `cv.md` | ✅ Stable. Geminos (Mar 2026–present, freelance AI Product Consultant) + EMM combined (Mar 2022–Feb 2026, 3 title progression) + Dolly intern. Summary: physical-to-digital bridge framing. |
| `config/profile.yml` | ✅ Stable. 10-priority sectors, `hard_filters` (no_switzerland_residence, no_defence_tech, good_for_people_filter). Archetypes: Software/Digital PM + Hardware-Software Bridge PM as primary; Technical PM + AI PM as secondary. |
| `modes/_profile.md` | ✅ Stable. Seniority Tier Policy section added (mid = primary; Senior+ = stretch; SaaS rule). SaaS-Specific Framing section. Swiss exclusion mirrored in Location Policy. |
| `portals.yml` | ✅ Stable. Title filter cleaned (standalone AI keywords removed from positive; 17 engineer/consultant/sales negatives added). 6 Swiss-HQ companies tagged `location_filter: swiss_hq`. Helsing + Pieps removed. Specialized = no tag (Workday URL). |
| `data/pipeline.md` | ⏳ 3 pending PM roles (all stretch Celonis); 2 evaluated → Procesadas. Known-scanner-limitations block at top (multi-location string truncation, API-only coverage gap). |
| `data/applications.md` | ⏳ 2 entries: #1 Wayve (2.8/5, Skip), #2 Coffee PDM (3.0/5, Skip, calibration). |
| `output/` | 4 PDFs: cv-generic-pm (approved sample), cv-coffee-pdm + coverletter-coffee-pdm (calibration, banner-flagged). |
| `reports/` | 2 reports: 001-wayve-2026-05-09, 002-thechefagency-coffee-pdm-2026-05-09. |
| `generate-pdf.mjs` | ✅ Page numbers enabled by default. |

---

## What was actually fixed in this session

- `portals.yml` title filter cleanup (removed standalone `AI`/`GenAI`/`Generative AI`/`LLM`/`Automation` from positive; added 17 engineer/consultant/sales/specialization phrases to negative).
- Seniority Tier Policy added to `modes/_profile.md` (mid = primary; Senior+ = stretch; SaaS rule; hardware/craft Senior accepted as primary).
- `pipeline.md` pruned 57 → 4 entries with `tier: primary|stretch` tags + format note + known-limitations block.
- Wayve TPM Robotaxi evaluated (#1, 2.8/5, skip — baseline for primary-tier off-target scoring).
- Coffee PDM at The Chef Agency evaluated (#2, 3.0/5, skip — calibration sample with CV + cover letter generated regardless of score).
- `generate-pdf.mjs`: page numbers added as default behavior.
- Helsing + Pieps removed from portals.yml. Specialized retagged with global Workday URL (no Swiss tag).
- Memory: 3 new feedback memories saved (no-repeat-files, per-file-diffs-before-apply, combine-emm-in-cv-pdf).

---

## ⚠️ Flagged in parking note but NOT yet applied — verify on resume

Your parking note says *"PDM/NPI/Industrial PM promoted to primary archetypes, scoring rubric corrected"*. **These changes were not made in this session.** Either:
- (a) you meant them as intent for the **next** session (capture them as work to do), or
- (b) misremember (no edits to roll back).

**Current archetype set in `config/profile.yml` + `modes/_profile.md`:**
- Primary: Software / Digital Product Manager · Hardware-Software Bridge PM
- Secondary: Technical PM · AI Product Manager

If PDM (Product Development Manager) / NPI (New Product Introduction Manager) / Industrial PM should be primary archetypes, that's a new edit pass on `config/profile.yml` (archetypes block) and `modes/_profile.md` (archetype table + Adaptive Framing rows).

**Scoring rubric:** the 8-dimension weighted breakdown used in reports #1 and #2 is currently inline in each report only — not formalized in `modes/oferta.md` or `modes/_profile.md`. If you want it formalized or revised, that's a separate edit pass.

**Recommendation:** clarify on resume which (a vs b) before proceeding to evaluation #3.

---

## Still pending

1. **Evaluation #3** — Celonis Senior PM - Celonis Labs (Munich), stretch tier. URL already in pipeline.md Pendientes: `https://job-boards.greenhouse.io/celonis/jobs/7638119003?gh_jid=7638119003`. Goal: see honesty flagging on stretch + judge whether tailored CV honestly represents the ~2 mo part-time SaaS exposure.
2. **Calibration discussion** — after #3, compare scoring vs gut on Wayve / Coffee PDM / Celonis; decide whether rubric needs adjustment.
3. **Job source coverage build-out** — see 4-layer architecture below.
4. **Recurring scan setup** — deferred until calibration confirms output trust.
5. **Coverage validation** for 9 Tier 1 brands once Playwright layer is in place.

---

## Planned 4-layer scan architecture

| Layer | Cadence | Tool | Coverage | Status |
|---|---|---|---|---|
| **A — APIs** | Daily | `scan.mjs` (Greenhouse / Ashby / Lever / Workday) | ~7 of 121 companies | ✅ Working |
| **B — WebFetch** | Daily | New layer: WebFetch on `careers_url` for companies without APIs | Adds ~50-80 of remaining 114 | ⏳ Not built |
| **C — Aggregators** | Daily | Otta (PM filter) + Welcome to the Jungle (DACH coverage) | Cross-portal discovery beyond tracked companies | ⏳ Not built |
| **D — Playwright** | Every 3 days | Full agent-driven mode (`modes/scan.md`) for SPA careers + visual scraping | Full coverage (all 121 + new discoveries) | ⏳ Not built. **Note:** browser/Playwright tools were not loaded in the last session env — verify availability before building Layer D. |

---

## 9 Tier 1 priority brands needing coverage validation (after Layer D / Playwright)

Once the Playwright layer is operational, verify these surface real PM/NPI roles via the new pipeline:

1. La Marzocco
2. Miele
3. Vorwerk
4. Ortovox
5. Mahlkönig
6. Bang & Olufsen
7. Niche Coffee
8. Eureka
9. Acaia

---

## Open flags / standing rules

- **Swiss exclusion is enforced.** 6 Swiss-HQ companies tagged `location_filter: swiss_hq` in `portals.yml` (JURA, Stromer, Mammut, Climeworks, Sonova, Scandit). Rule applies to ROLE location, not company HQ — keep companies; auto-skip Swiss-located roles only.
- **Helsing removed** — defence-tech, regardless of ethics flagging.
- **Pieps removed** — "good for people" filter (2020 transceiver recall / associated deaths).
- **Specialized kept without Swiss tag** — Workday global portal URL active, role location evaluated per JD.
- **Combine successive same-company roles in CV PDFs** (not in `cv.md`); page numbers default-on; calibration banner used for sub-threshold PDFs.

---

## Exact next command to run after restart

```
Resume from session-resume-v2.md. First clarify the archetype + rubric items I flagged
(PDM/NPI/Industrial PM as primary? scoring rubric formalized?). Then proceed to
evaluation #3: Celonis Senior PM - Celonis Labs (Munich), stretch tier.
URL: https://job-boards.greenhouse.io/celonis/jobs/7638119003?gh_jid=7638119003
```

---

## 10-line summary

1. **Where we are:** career-ops fully set up. 2 evaluations done (#1 Wayve 2.8/5 skip, #2 Coffee PDM 3.0/5 calibration). Both rated honestly.
2. **What works:** config files stable (profile, _profile, portals, cv); generate-pdf with page numbers; scan.mjs (API layer); merge-tracker flow; tier policy (primary/stretch).
3. **What works:** evaluator handles primary-tier off-target (Wayve) and sector-match-but-wrong-role-type (Coffee PDM) without inflation. Both reports + tracker entries clean.
4. **Pending #1:** Evaluation #3 (Celonis Senior PM Munich, stretch) — URL ready in pipeline.md.
5. **Pending #2:** Calibration discussion after #3 — compare scores vs gut, tune rubric if needed.
6. **Pending #3:** Build scan Layers B/C/D (WebFetch + Aggregators + Playwright) for coverage beyond the 7-company API gap.
7. **Pending #4:** Recurring scan setup — deferred until calibration trust.
8. **⚠️ Flag:** Your parking note mentioned *"PDM/NPI/Industrial PM promoted to primary + scoring rubric corrected"* — **those changes were not actually made this session.** Resume by clarifying whether that's intent or misremember.
9. **Standing rules:** Swiss exclusion enforced (role-location, not company-HQ); Helsing + Pieps removed; combine-EMM in CV PDFs; page numbers default.
10. **Resume command** (in the file): clarify archetype/rubric question, then evaluate Celonis Senior PM Labs Munich.
