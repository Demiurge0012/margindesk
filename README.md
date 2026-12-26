# MarginDesk

**The follow-up desk for HVAC/R shops.** A local-first, mobile-friendly operational MVP that puts five shop-management workflows on shared synthetic records: cash closeout, estimate follow-up, parts, agreement margin, and dispatch exceptions.

**Not another diagnostic chatbot.** MarginDesk tracks what is stuck, prepares the next action, and leaves approval with people.

## Modules

- **Cash & closeout:** completed-job billing blockers, customer PO requests and references supplied by the office, separate draft creation and issued-invoice approval, overdue receivables, and reminder drafting. Draft approvals remain visible in the owner queue.
- **Estimate follow-up:** age and last-contact tracking, customer follow-up drafts, and accepted-estimate → job → planning review → dispatch linkage. Accepted jobs need confirmed site, skill, cost, hours, travel, deadline, and PO status before assignment.
- **Parts & purchasing:** vendor promise dates, linked job blockers, physical-receipt confirmation, and receipt → dispatch linkage.
- **Agreement margin:** annual recorded labor, parts, travel, and emergency-cost reconciliation; deterministic target pricing at 35% gross margin; internal-only repricing proposals.
- **Dispatch exceptions:** skill-compatible next-slot suggestions using assigned hours and travel estimates, with visible deadline and overtime warnings. The dispatcher confirms each assignment.
- **Owner briefing:** every figure traces to the record store, including draft invoices awaiting approval; latest actions are downloadable.

## Hard release boundary

This release contains **synthetic customers, jobs, prices, and schedules**. It does **not** identify real shops or obligations. All customer and company information is fictional.

The static demo has no accounting, email, GPS, FSM, supplier, or paid AI connection. Queueing a message does not send it. Approving an invoice does not modify an accounting ledger. Assigning a job does not notify a technician. Buttons only modify the synthetic records persisted in this browser. The interface and action log repeat those limits next to actions.

**This is not yet a production integration or a deployed shop-facing service.** Production use requires OAuth consent, tenant isolation, secure token storage, authoritative accounting writes, durable audit logs, delivery monitoring, role-based approvals, rate limits, opt-out/compliance handling, and backups. See `src/views/ConnectionsView.tsx` for the visible release boundary.

## Run and validate

Requires Node.js 22.12+.

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5191`. Seeded records provide an immediately usable office workflow. Reset synthetic records under **Connections & controls**.

```powershell
npm run build
npm test
npx playwright install chromium  # first browser-test setup
npm run test:e2e
```

Unit coverage includes source-tied metrics, monetary cents, closeout blockers, PO references, draft vs. issued separation, no-send semantics, truthful last-contact dates, accepted estimate planning, source-record technician skills, deadline warnings, receipt and dispatch linkage, agreement economics, and the protected AI drafting API. Browser coverage exercises desktop/mobile closeout, keyboard focus, reminders, estimates, agreements, receipt → dispatch, accepted-job planning, persistence, and responsive overflow.

## Optional live language assistance

The public static demo uses deterministic templates. The optional server-side `api/draft.js` is protected by `MARGINDESK_ACCESS_CODE`; it can rephrase a reviewed draft and rejects changed identifiers, dollar amounts, recognized calendar dates, or number tokens. Agreement drafts must retain their internal-review label. A person must still review the wording and source facts. The endpoint cannot send mail, issue invoices, or take shop actions.

For a **protected Vercel full-stack deployment**, use host secrets—never source code or chat:

1. Set `OPENAI_API_KEY`, `MARGINDESK_ACCESS_CODE` (private random 12+ character phrase), and optionally `OPENAI_MODEL`.
2. Set `VITE_LIVE_ASSIST=true` at build time.
3. Put the deployment behind shop authentication before real use. The endpoint only protects language generation, not a tenant data store.

Example local configuration is in `.env.example`. Never put secrets in `VITE_OPENAI_*`; that would bundle them into public JavaScript. The live provider has not been enabled or billed by this release.

## Hosting the static demo

The checked-in `docs/` output is configured for GitHub Pages from the `main` branch. Sources use a correct `/margindesk/` base path in production:

```powershell
npm run demo:build
npm run test:static
```

Deploy through Vercel for optional language assistance, or regenerate `docs/` and commit for the static Pages demo. Settings instructions and connection requirements ship in the app and repository.

## Product economics to validate—not promises

The model is measurable: reduce completed-but-unbilled work, receive overdue payments sooner, pursue unanswered estimates, avoid scheduling against missing parts, and inspect low-margin contracts before renewal. Synthetic dashboard figures are examples, **not claimed savings or recovered cash**. The next business milestone is a consented read-only shop pilot and a comparison against its current office workflow.
