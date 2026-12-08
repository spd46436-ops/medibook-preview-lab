# MediBook webhook-only Deploy Preview — local preparation

**Status: NOT DEPLOYED, NOT PROVIDER-TESTED. Do not deploy to production or re-enable the existing webhook.** This is an isolated experimental receiver, not the full app or a billing system. It does not create subscriptions, provide Checkout, process a queue or grant access. It stores verified event metadata in the existing test queue only. The shared Supabase project still implies service-role risk.

## Safety design

- Requires platform context site name `celebrated-lollipop-6eb013`, deploy context `deploy-preview`, and `published === false`. Missing or different context fails closed. Actual Netlify runtime behavior is not yet verified.
- Separately named preview-only runtime variables: `MEDIBOOK_PREVIEW_WEBHOOK_ENABLED`, `MEDIBOOK_PREVIEW_TEST_KEY_ID`, `MEDIBOOK_PREVIEW_WEBHOOK_SECRET`, `MEDIBOOK_PREVIEW_ACCOUNT_ID`, `MEDIBOOK_PREVIEW_SUPABASE_SERVICE_KEY`. No credentials are in this package. A unique, strong new webhook secret must be used only for a Razorpay Test webhook; never reuse a Live secret. Netlify secret settings require Functions scope and Deploy Preview context.
- Signature is validated over bounded raw bytes; account, event and ID validation precedes writes. A fixed Supabase hostname prevents redirect or arbitrary host credential disclosure. Only the existing test queue RPC is called. Database errors yield 503. 200 means queued or duplicate, not payment success.
- No scheduled function: manual queue processing strategy and E2E testing remain separate. One old test attempt exists; the initial webhook event was never received. Rotated secrets do not validate retries signed with previous secret. Do not repeat checkout, mutate attempts, or replay until there is a reviewed recovery plan.
- A malicious party with service-role credentials can bypass RLS across shared tables. Before using a preview, consider replacing the shared service key with a least-privilege test-only server credential or narrowly scoped proxy; no isolation claim is made. Never copy secrets into the repository, screenshots or chat.

## Local verification

`npm test`: five suites passed with synthetic payloads and fake database. Node 20 bundle completed. This does not prove Netlify build, request-context semantics, secure runtime secrets, real webhook delivery, worker execution, refund/cancellation or production safety.

## Deployment prerequisites / blockers

A genuine Deploy Preview (such as a Git pull request) is documented as zero deployment credits, but runtime requests/compute still consume the team's credits. Connecting Git to a Netlify project can trigger a production build: investigate and lock publishing before linking, and do not proceed until the trigger/credits are understood. CLI drafts are described as non-production, but Netlify credit docs do not explicitly state draft deployment billing; do not claim the same 0-credit rate without verification. A Git provider account or a different proven preview mechanism, user-controlled authentication, and explicit preview-context environment setup are needed. Do not use Netlify Drop because it publishes to production. Full preview secret setup and real provider testing require user cooperation; credentials must stay in the platform UI.
