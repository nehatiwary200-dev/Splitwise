# v5.2 deployment and evidence check

This archive uses the original Splitwise Research Studio v5.2 mint interface and API. Only documentation and the offline API contract test were added to the existing package.

## API contract

GET /api/classify returns model_requested and prompt_sha256. A successful GET is configuration information only. It does not contact Gemini or confirm credentials.

POST /api/classify accepts a JSON object containing items, with each item having id and text. Up to five can be sent without an owner run code. Successful valid results contain id, topic, delay_reason, evidence, status and quote. The meta object contains model_requested, prompt_sha256, model_version and processed_at.

An invalid classification may return an item containing id and error rather than the normal fields. An API error returns a non-2xx response, not a results array. Gemini may omit modelVersion, in which case model_version is null. The evaluation script intentionally stops if the model version is absent or changes. Check errors and preserve partial results.

## Environment

Configure GEMINI_KEY, GEMINI_MODEL, UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN as server environment variables. Select a fixed model your project supports. RUN_CODE is needed for the owner-only dataset run or batches larger than five. No actual credentials are included in this archive.

## Offline checks

The package includes 27 offline tests. These use simulated Gemini responses and simulated failures. They do not verify Vercel routing, real provider credentials, Upstash availability, Gemini quota or production model output. Run locally with:

    node --test tests/*.cjs

The supplied evaluation runner was also checked with a dry run and simulated tests. No live requests were made.

## What is and is not established

- The 2,400 input rows include 40 reserved items with hidden text. The fixed sample has 300 eligible comments. The published results file contains no classifications.
- The dashboard has code to show themes, first-hand counts, quoted excerpts, source splits and a comparison table with researcher-entered judgments. No finding or score exists until a run is completed and checked.
- Public posts do not represent quiet settlements. The app explains this limitation and recommends comparing with interview or survey accounts. The public dataset cannot quantify people who never post.
- Source permissions, original links and location are not established for all records. Review before making feedback publicly accessible or sending it to a provider. The ZIP itself contains public comment text; a Vercel preview can still be accessible, depending on protection settings.
- The saved validation and blind evidence remain private. No evaluation or accuracy score is included. Match counts against model-drafted references must not be described as independent hand-labelled accuracy.
- Captured outside payments and late recording are distinct from a late payment. A seven-day outcome requires evidence of the bill-entry time and relevant payment timeline.

## Test order

1. Configure the environment and deploy a protected preview using the full root contents.
2. Open the preview and check that the empty state appears. Visit /api/classify to inspect the GET metadata.
3. Test one permitted non-test comment in Classification lab. This calls Gemini and may use quota.
4. Confirm model version, relevant output fields and usage before running the separate evaluation script or fixed sample.
5. Check source rights and human evaluation evidence before any public release.
