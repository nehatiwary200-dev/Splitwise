# API contract package • 31 December 2026

- Added offline GET and POST contract tests and DEPLOYMENT_AUDIT.md.
- Preserved the original v5.2 front end, API, research data, configuration and empty results.

# Colour update • 31 December 2026

- Updated the interface to a brighter Splitwise-inspired mint and teal palette with dark, readable text.
- Preserved the layout, labels, classifier prompt, research data and deployment configuration.
- This is an independent research prototype. The palette is visually inspired by the public site and is not a verified official brand specification.

# v5.2 • 30 December 2026

- Moved BR01 to BR20 into draft-only Tuning. Previous all-negative examples remain on Controls in the private workbook.
- Reserved 20 fresh public comments for independent labels. Only fingerprints and source IDs are packaged for external test rows.
- Added a separate count of actual payment reasons, payment recording issues, no stated reason and known day-seven outcomes. Comparisons count exact reasons and invalid replies.
- Isolated comparison history from earlier releases. Previous data and sample remain unchanged.
- No Gemini score, deployment or payment outcomes are included. The classifier prompt is unchanged.

# Splitwise Discovery Engine

## v5.1 · 30 December 2026

- Changed the validation workbook to BR01 through BR20. The revised set includes 17 excerpts from 15 Reddit discussions and three articles. Eight rows were replaced, four retained excerpts were shortened and the order changed.
- Retained protection for previous test entries. Reject retired Blind IDs, check source, order and exact text, and keep evaluation history separate by release.
- Kept the original 2,400 inputs, 20 Tuning items, model prompt, fixed sample and empty research results. All external excerpts, source links and hand labels stay in the private workbooks.
- The test is for classification only. It does not establish the share of bills paid within seven days. The original v5 performance checks below apply only to that release.
- Local checks cover import, reserved rows, version separation and error cases. No live model run, new deployment or accuracy score is included.

## v5 · 30 December 2026

Based on the v4.1 Git package. The original layout, analysis tools, deployment settings and Gemini prompt are retained.

### Done and tested

- Added a single opening question and one View findings button. It opens nine evidence cards. The existing five tabs remain available.
- Each card shows distinct supporting comments, its denominator, source breakdown, a printed confidence rule and exact excerpts with IDs when available. Weak evidence remains visibly marked. Unknown timing, paid-but-unrecorded cases and confirmed late payments stay separate.
- Added a repeatable selection of 300 comments, an owner-run selector, progress, exclusions, source mix and a downloadable list of IDs. The full run remains available. The sample is selected but has not been sent to Gemini.
- The fresh external Blind set is separate from the 2,400 research rows. The previous Blind items are retired and blocked from scoring. Both private workbook formats passed the local reader. Reordered and changed texts were rejected. No private workbook content or suggested labels are included in the public package.
- All 21 automated tests passed with Node and simulated services. They cover empty and partial results, repeatability, exclusions, invalid quotes, unsafe text rendering, confidence thresholds, the difference between late payment and late recording, quota failures, retries and existing v4 functions.
- Phone-width and desktop checks used the local app in a Qt WebEngine 5.15.2 browser with Chromium 83. The opening, all tabs, expanded source tables and partial evidence cards fit at 320, 360, 390 and 1,280 CSS pixels. Wide tables and the phone navigation scroll inside their own containers.
- The simulated sample API returned HTTP 503. The app retained all ten affected IDs after reload and accepted no labels for that request. A separate local fixture exercised partial loading with 12 synthetic results and one pending row. No fixture is present in data/results.json.

### Sample audit

2,400 rows minus 94 repeat copies and 40 original protected items leave 2,266 eligible comments. The 20 fresh Blind excerpts never enter Input. Draw seed 507193. Each source gets up to five places first. Further places follow remaining source sizes, with largest remainders first. Names break ties. Lexically sorted sources and IDs, Mulberry32 and Fisher–Yates make the selection repeatable. The manifest in tests records the exact ordered IDs.

| Source | Selected |
|---|---:|
| Google Play | 145 |
| App Store | 135 |
| YouTube | 6 |
| Trustpilot | 6 |
| Reddit | 6 |
| Other | 2 |

The two app stores contribute 280 of 300. This is a sample of public comments with small sources deliberately given extra weight. It cannot represent all users or establish Indian residence.

### Local load checks

Each trial used a fresh browser profile and a local HTTP server. Times are medians in milliseconds from navigation. “Cards ready” means all nine cards had been inserted after reading and checking the JSON files. The page contained no saved classifications during these timed checks. No CPU or network throttling was used.

| Width in CSS pixels | Trials | First content painted | Load event | Cards ready | Cards ready range |
|---:|---:|---:|---:|---:|---:|
| 320 | 1 | 91 | 51 | 200 | 200–200 |
| 360 | 1 | 92 | 43 | 166 | 166–166 |
| 390 | 3 | 76 | 78 | 176 | 166–270 |
| 1280 | 3 | 132 | 105 | 265 | 230–282 |

The browser requested the HTML, three static JSON files and a browser favicon. No request went to the classifier during page load or navigation. The workbook reader loads only when an Excel file is checked.

| File | Raw bytes | Local gzip bytes |
|---|---:|---:|
| index.html | 98,620 | 32,603 |
| data/items.json | 457,344 | 135,327 |
| data/research-meta.json | 57,336 | 8,189 |
| data/results.json | 3 | 23 |
| workbook.js | 55,856 | 14,399 |
| api/classify.js | 13,996 | 5,500 |

The four initial application files total 613,303 raw bytes and 176,142 bytes under local gzip compression. The API file runs on the server. Compression here is a file-size calculation. Actual transfer sizes and timings depend on hosting, connection, device and the eventual size of results.json.

### Done but not tested live

- The owner sample run, Gemini response handling, Upstash limits, model freeze, full-run resume and deployment path were checked with local data or mocks only.
- Real phone hardware, Vercel network performance, Google Sheets, Apple Numbers and the speed of a fully classified public dataset have not been tested.

### Not done

- No change to the deployed site, repository, prompt, payment flow or personal judgments.
- No paid run, public research results, human labels, Blind evaluation or score. The supplied results file remains empty.
- No claim that every delay has a known reason, that timing is established or that the project measures a settlement rate.

### First live step

In a private preview open Run dataset, choose Fixed sample and estimate. Keep the request cap at one until the returned evidence, quota and model are checked. The owner can then finish the remaining sample, review the export, replace data/results.json and redeploy. A clean browser must show the saved findings without calling the classifier.

---

## Earlier versions

## Validation update v4.1

The classifier and its v4.0 prompt are unchanged. Keep both Excel files private. Load the labelled engine workbook in Validation and check Tuning first. The separate Blind record preserves column H notes. In the engine workbook H to K are predictions. The local checker verifies ID order, source and text, counts complete labels and reports how many comments establish a day-seven outcome.

An assisted workbook is for practice only. The app checks the Audit marker and filename. CSV cannot carry the marker, so disclose the label source accurately. These safeguards cannot prove independence. Use a clean file with an independent reviewer for formal Blind. Reserve a new set if any Blind example influenced tuning.

Set GEMINI_MODEL to a fixed model available to your project before Tuning. After a complete comparison, review the differences, save the evaluation, then select Freeze reviewed Tuning. A new Tuning run clears the freeze. Blind checks the stored tuning run, prompt, dataset and requested model before comparison and checks the returned model version during each batch. Keep the same browser and origin. Local controls are not global enforcement. Never submit a practice score as independent accuracy.



## v4.0 — Excel research release

- Switched the working dataset to Excel Input. Preserved 2,400 source IDs, 2,383 usable dates and both 20-item sets. Omitted the 40 test texts from the Git package. The full private workbook stays separate.
- Counted 94 repeat copies once and flagged short comments. Excluded both test sets from the ordinary research run. The pool contains 2,266 distinct comments.
- Separated payment timing, actual recording and explicit delay reasons. Added source-backed details about amounts, group size, checks, expectations, group conversations, unmet needs, fast settlements and the last payer.
- Added per-source totals at each stage, rating comparisons, missing timing, evidence excerpts and editable opportunity judgments. Preserved the review journey and the existing layout.
- Added local workbook and CSV checks, model provenance, independent versus assisted label disclosure, resumable comparisons, disagreement notes and private evidence exports.
- Raised the text limit to 3,000 characters. Changed owner batches to 5 or 10. The default request limit is one. Larger runs require confirmation. Public requests remain capped at five comments.
- Added a lazily loaded Excel reader, 20-row explorer pages and per-result browser storage. Added a private Google Sheets import helper with no second AI prompt.
- Replaced stale data and deployment instructions. Included offline tests, mock service responses and a prompt version update utility. No live results, accuracy score or user judgments are bundled.
- The notes below describe older releases only. Their import counts, limits and workflows are historical.

## Cost and performance revision

- Added a no-AI pre-run estimate and explicit start action.
- Reuse exact duplicate text and compatible saved labels, keyed by prompt hash and requested model.
- Stop on quota errors instead of automatically retrying. Resume from saved results.
- Reduce dashboard refresh frequency during runs and skip hidden explorer rendering.
- Combine Redis rate counters into one REST request. Redis command charges may still apply.


## Git-ready packaging

- Combined browser scripts into index.html and server helpers into api/classify.js.
- Combined date metadata into data/research-meta.json. Runtime behavior and classifier prompt are retained.
- Development tests and the Excel import utility remain in the full V3 source archive.

## v3 — Research review controls

- Added editable researcher judgments alongside first-hand reason counts, sources and verified source quotes.
- Added a five-step journey graphic using manual, quote-backed evidence notes. Unchecked stages remain Unknown.
- Flagged normalized repeated text and added an optional count-once analysis switch. Original data and full exports are preserved.
- Joined review dates by exact ID from the supplied review workbook. No IDs matched, so dates remain unavailable. Added a repeatable local join script and audit.
- Changed validation to public batches of five with pacing. The owner code remains for full dataset runs.
- Clarified missing-key, missing-Upstash and quota messages. Improved narrow-screen layouts and added a plain-language limits section.
- Removed the sample comment button. The classifier prompt is unchanged from v2. No blind-test items were used to develop examples.
- Added local tests for research helpers and public validation. Gemini responses are mocked. No live results or accuracy scores were generated.


## v2 — Research dashboard and classifier revision

- Restored the evidence funnel, comparisons by source/group/payment method, rating comparisons and source-verified quotes by delay reason.
- Expanded the explorer to show topic, reason, evidence type and settlement status.
- Added an explicit "Other or new reason" label with a short description. The prompt requires an explicitly stated reason and uses "None stated" otherwise.
- Added server-side request limits, a shared Redis REST counter option required on Vercel, and an owner code for batches larger than five.
- Paced batch requests by at least 10 seconds, added bounded quota retries and downloadable failed IDs.
- Added prompt version, prompt SHA-256, requested model, provider-reported model version (when available), and processing timestamp to each result.
- Kept missing source URLs, dates and geography visible. The source data was not changed.

## v1 — Initial classifier

Original fixed-label classifier and dashboard. No verified evaluation results were supplied in the archive.

## Evaluation record

No live Gemini run or human-label agreement score has been recorded for v2. Local automated tests use mocked provider responses. Record actual failures, human corrections and before/after scores after running the model.
