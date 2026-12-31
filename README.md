# Splitwise Research Studio v5.2

**Start here for deployment and API checks:** DEPLOYMENT_AUDIT.md

**Start with View findings.** The opening question leads to Answers. Open Overview for the original analysis, Explore data to check a source ID, Classification lab for individual examples, Validation for a private review, or Run dataset to process the sample or the full set. The existing design, classifier prompt, schema, dataset and deployment configuration are preserved.

## Version match

Deploy all files from this release together. The Excel workbook is private. Keep it out of Git. Older versions expect different IDs. The classifier prompt, original inputs and 300-item sample are unchanged. This release uses separate browser storage for first comparisons.

## Current state

The research set has 2,400 original rows and 2,266 eligible distinct comments. This release has an empty results file. A count of zero analysed items means there are no findings yet. No accuracy score is included. No messages, reminders, payment actions or incentives are involved.

## How to obtain sample findings

1. Deploy the contents of this folder to a private Vercel preview with server variables configured as described below. On first open, the app reads three JSON files. It never runs Gemini when the page opens.
2. In **Run dataset**, leave **Fixed sample** selected. Review the source mix and selection method. Select **Estimate selected run**. From a clean start the estimate is 30 calls with 10 comments each, or 60 with five. The estimate checks configuration and does not classify comments.
3. Keep the initial cap at one request. Check the model, quota and output. Use the owner code to start a run only with permission to send this material to the configured provider. A cap above one triggers a confirmation and uses the existing pacing. Leave this tab open. After a failure, save the failed IDs and estimate again to retry only missing rows.
4. Open **Answers** and select **Fixed sample only**. The sample stays fixed, even when some items fail. Overview covers all accepted comments. Use Explore data to inspect any quoted ID. All counts are comments. They cannot measure the share of expenses settled within seven days.
5. Use **Download all saved results**. The export includes all compatible accepted rows, including any other prior run in that browser. Use a clean browser profile if publishing only the sample. Inspect the file before replacing data/results.json and redeploying. A fresh browser should show the saved results without a provider request. Never publish a private workbook, private notes or the evidence log.

## Sample design

The engine collapses text differing only in case or whitespace and uses the first source in Input. It excludes 94 copies plus 40 protected original items. The 20 Tuning excerpts and 20 Blind excerpts are separate from Input. The seed is 507193. A minimum of five per source is taken where possible. Remaining slots follow the remaining source sizes using largest remainders. Ties are decided by source name. Source and ID order is lexical. Mulberry32 drives Fisher–Yates shuffles within each source and across the final selection. See tests/sample-manifest.json for the exact order. Sampling does not require a model.

Smaller sources have more weight than a strictly proportional draw. The sample is heavily weighted toward app stores. Country and residency are unverified. Public complaints can obscure uneventful settlements. Compare with recent interviews covering both quick and slow bills. Keep public, interview and survey counts separate.

## How the Answers cards work

The count on each card covers distinct eligible comments with at least one relevant excerpt. The denominator is printed on the card. Each row gives its own count and base. Sources use the same card base within each source. One account can appear in several rows. Excerpts must occur literally in the matched source text. Labels can still misunderstand those words. Excerpts are illustrations, never complete transcripts. The quote panels show up to five examples per part.

- Day seven starts when the bill was added. All shares must have been paid by then. Outside payments and their records are distinct events. A missing update does not demonstrate a missed payment. Identical record and late-payment excerpts alone are treated as uncertain.
- The method, group and first-payer descriptions require both a model category and a matching phrase. Literal checks can miss Hindi, Hinglish and other wording. The classifier identifies the writer paying first. The final payer needs its own excerpt.
- The group comparison uses accounts with supported timing. Only unambiguous numeric group sizes and INR amounts with an explicit bill or share context enter size and amount bands. Like amounts are compared separately. Unknown details stay outside the relevant split.
- Unmet needs require identical wording in at least two distinct comments after case and spacing are normalised. This conservative rule can miss paraphrases. No AI clustering or new calls have been added.
- The weakest required part sets confidence. Limited requires three comments from one or more sources. Moderate requires six from at least two sources. Strong requires twelve from at least three sources. Otherwise the card reads **Not enough evidence**. For a comparison, two groups must qualify per dimension. For repeated needs, the best supported phrase sets the level. These are transparent coverage rules chosen for this release. They do not measure statistical confidence or model accuracy.

## Independent review

Use the private Splitwise_Label_Neha.xlsx workbook. The BR examples with previously exposed model suggestions are now practice Tuning only. The new F01 to F20 items are purposefully selected excerpts from 20 public Reddit discussions about bills. They come from a mix of Indian and other communities, with no claim about residence. Source URLs and publication dates are on Sources. These 20 comments cannot measure the population rate or represent all users.

Only Blind uses your_ columns. Enter those labels yourself using the guide and column C. Save a dated Excel copy before seeing any predictions. Draft labels on Tuning, Practice and Controls are for diagnostics only. The engine reads only Input, Tuning, Blind and Audit. Do not post workbook files publicly. Old exports are not compatible with this release.

## 1. Put only this project in GitHub

1. Extract the ZIP. Open the folder containing index.html. Keep api, data, tests and tools in their original locations.
2. Create a branch in your existing repository. Replace the previous app files at the project root with this folder’s contents. Do not place the ZIP itself or another wrapping folder at the root. Remove obsolete public data copies from the new branch after confirming they are backed up. A new release does not remove old files from Git history or older deployments.
3. Keep .gitignore and .vercelignore. The workbook, the separate Google Sheets helper, AI-assisted review, survey data, interviews, private notes, keys and evaluation downloads stay outside Git. Tests and the update tool are included for development and excluded from Vercel hosting.
4. The site exposes 2,360 non-test source rows, including repeat copies. Verify rights to republish and send them for classification before public deployment. The workbook does not prove collection permissions, original URLs or residence. If permission is unresolved, keep the repository and preview private. The 40 original protected texts and both versions of the external test texts are omitted from the public package. Their IDs, source metadata and matching fingerprints remain. Fingerprints allow a person who already has a comment to check a match.
5. Review the branch and its Vercel preview before merging. Keep older, separately hosted versions in mind when assessing test independence.

## 2. Configure Vercel, Gemini and Upstash

1. Create or select a Gemini API key for the intended project at [Google AI Studio](https://aistudio.google.com/apikey). Check that the project can call a model with [structured output](https://ai.google.dev/gemini-api/docs/structured-output). Check your quota and billing settings.
2. Open [Upstash](https://console.upstash.com/), select or create a Redis database, then use its REST connection details. Copy the HTTPS REST URL and writable token. The read-only token cannot update the shared counters.
3. If the repository is already linked to Vercel, open that project. Otherwise use [Vercel New Project](https://vercel.com/new), import the repository, choose the directory with index.html and api as the project root, select Other and leave the build command empty. Use the project root as the static output. No front-end build or package install is required.
4. In Project Settings, open Environment Variables. Set the values below for the environments you are testing. Do not put them in Git, HTML, public environment-variable prefixes or screenshots. In Preview, use separate test values where possible.
5. Deploy or redeploy after changing environment variables. Open the new deployment, then open /api/classify on the same domain. The GET response should show prompt_version v4.0, model_requested and a prompt fingerprint, with no secrets. It does not contact Gemini or confirm that the credentials work.

| Server variable | Meaning |
|---|---|
| GEMINI_KEY | Gemini API key from the selected project |
| UPSTASH_REDIS_REST_URL | HTTPS URL for Redis REST access |
| UPSTASH_REDIS_REST_TOKEN | Writable REST token |
| RUN_CODE | Private, unpredictable owner code you choose. Enter it only in Run dataset. It is required for owner runs, including a final short batch. |
| GEMINI_MODEL | Optional model identifier. The inherited fallback is gemini-flash-latest. Check availability in your project and select a stable supported model before formal evaluation. |

A missing Gemini key or Upstash setting stops classification on Vercel. The site can still display the data and run workbook checks. Local in-memory counters are for development only. An invalid owner code stops owner runs. Public lab and validation calls need no owner code. IP and shared minute limits do not cap daily spending. Check provider usage and billing limits before exposing the API.

## 3. Test without spending quota

With Node 24 or another compatible Node version, run this from the extracted project directory.

```sh
node --test tests/research.test.cjs
```

Tests use simulated services. No real feedback is sent to Gemini. The page needs HTTPS or localhost to verify the local data. Opening the HTML directly from disk is insufficient.

- Overview should show 2,400 collected, 94 repeat copies, 40 held out and 2,266 eligible. With the supplied results file the classified count is zero. Source coverage should load without an AI call.
- Explore data should page through 20 records at a time and hide protected texts. Compare repeated, short, reserved, failed and pending rows.
- In Validation use Check file locally. The supplied workbook should match 2,400 rows in Input, 20 in Tuning and 20 in Blind. Tuning starts with 20 complete model drafts. Blind starts with zero hand labels and cannot run until all 80 cells contain valid choices.
- Run dataset → Full dataset → Estimate selected run calls only the configuration endpoint. Ten comments per request gives 227 initial requests. Five gives 454. These figures assume no failures or repeats of requests. They are not a cost estimate.
- Check the site on a 360 px phone, a 390 px phone and a desktop. Verify the navigation, scrollable tables, error text, keyboard use and saved progress. Use a clean browser profile when checking what a mentor sees.

## 4. First live check and human evaluation

1. In Classification lab submit one permitted, non-test public comment, without private information. Inspect the returned fields and compare each excerpt with the original. Lab results never enter the research counts. Live calls may incur provider charges.
2. Save the labelled Blind sheet in the full Excel workbook and preserve a dated copy. Keep the reviewer’s labels in D to G unchanged. Run Tuning only for practice on a fixed model. The app identifies Tuning drafts automatically.
3. In Validation, select Tuning and check the workbook locally. Run the comparison and save the JSON and TSV. Paste the TSV into H2 to K21 of Tuning. Compare the first output before any prompt changes.
4. The browser sends five comments per call, with only each ID and text. The model never receives the labels. Pause and retry interrupted calls from the same browser. A rejected output counts as a miss. A failed service call produces no classification.
5. Use Tuning alone for changes. If a Tuning correction requires a prompt update, edit PROMPT and increment PROMPT_VERSION in api/classify.js, then run `node tools/update-prompt.cjs`, rerun the tests and deploy the two files together. Changes to categories require a matching workbook, server and dashboard release. Do not mix scores across releases.
6. Use Freeze reviewed Tuning in the same browser. Check that a fixed Gemini model and version are available. Preserve any earlier first run, then check the completed Blind sheet. If you have seen predictions for these items, use an independent reviewer.
7. Run Blind once. Save JSON and TSV. Paste the TSV at Blind H2. Review each field separately. Record the number of reference rows with a stated payment reason and how many matched. Separate missing records, missing causes and known timing. If no bill has usable timing, report that timing was untested.

## 5. Run the research set and publish only reviewed findings

1. Use Run dataset. Estimate first, choose 5 or 10 comments per request and start with the default cap of one request. Enter the owner code. Check the output and quota before continuing.
2. Keep the tab open. Completed items are saved locally. After a failure, export failed IDs and your partial results. Correct the underlying problem and estimate again to resume. Reuse requires matching data, prompt and model. If the provider version changes, save the earlier work separately. Do not combine incompatible runs.
3. Inspect supported reasons, recording gaps, each timing excerpt and the original context. Set your own impact, influence, constraints and research decisions. Journey stages require manually entered exact evidence. Keep judgments and local notes private.
4. Save results.json. Verify it contains only the intended public research results. Replace data/results.json in Git and redeploy. Every row in this file will be public. Check in a private window that the published totals match. Confirm partial results are labelled partial.
5. Download the private evidence log after evaluating and reviewing. It contains local counts, version information, recorded disagreements, decisions and limitations. Some fields stay pending until real runs occur. Review the file and remove identifying details before sharing a separate evidence document. No automatic public sharing occurs.

## 6. Private workbook compatibility

The optional v4 Google Sheets helper has the former ID list. Do not use it to import the new Blind results. Use the built-in local workbook check and Excel predictions export for v5.2.

## 7. Original input audit and limits

| Check | Original ZIP | Excel release |
|---|---:|---:|
| Input rows | 1,358 | 2,400 |
| Google Play | 1,224 | 1,230 |
| App Store | 88 | 1,108 |
| Reddit | 24 | 24 |
| YouTube | 21 | 21 |
| Trustpilot | 1 | 15 |
| Other | 0 | 2 |
| Original Tuning exact text matches | 12/20 | 20/20 |
| Retired Blind text matches | 16/20 | 20/20 |
| Excess repeated entries | 68 | 94 |
| Rows of three words or fewer | 219 | 285 |

The old ZIP and Excel share 1,304 distinct exact texts. Only 45 old rows matched ID, source and text simultaneously. The original collection process does not explain the ID changes. The research input is unchanged from v4.1. The fresh Blind set is separate. It keeps 2,383 calendar review dates. Seventeen relative dates stay unavailable. Review dates cannot establish when an expense was added.

Duplicate detection ignores case and extra whitespace. Identical wording can come from different people. A repeat group counts once, under the first source in Input. The research set contains 2,266 distinct comments. Shortness is a flag, never automatic proof of a problem.

App stores supply 2,338 of 2,400 raw rows. Compare the rating groups and non-store sources before drawing conclusions. Country of residence and permissions are not verified. Do not describe this as an India-only sample.

Each topic uses all successfully classified comments in that source as its base. Reason comparisons use all eligible first-hand shared-expense accounts in the group, including no stated cause. A missing update is counted separately. A row with a separate payment cause and recording gap can appear in both panels. Do not sum overlapping panels. An exact excerpt verifies its wording only. Check its meaning before citing it. Amount and group-size excerpts stay in the original units. Verify the base and comparability before aggregating them.

The clock starts when an expense is added. All shares must be paid by day seven for an on-time result. One unpaid share keeps an expense open. An open account of uncertain age is not a confirmed miss. A late record cannot establish late payment. The business rate needs an expense cohort with a complete observation window. This dashboard counts comments.

Quiet settlements are underrepresented. Recruit recent quick and slow groups across more than one setting. Ask about one shared expense, when it was added, when the final share was paid and when the ledger changed. Keep interviews and survey denominators separate. Never count a missing post as a success.

## Help

- Missing configuration — check exact variable names, environment selection and deployment version.
- Redis unavailable — verify the HTTPS REST endpoint, writable token and database availability.
- Quota warning — respect the indicated wait, check provider usage and avoid repeated clicks. The app does not automatically retry quota errors.
- Model or schema error — confirm the chosen model accepts structured JSON. A smaller batch may help timeouts.
- File mismatch — deploy index.html, api/classify.js and data together. Do not patch old results by changing IDs.
- Browser storage full — save exports before closing. Storage is local to this browser and domain.

Official setup references include [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables), [Upstash REST](https://upstash.com/docs/redis/features/restapi) and [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key).
