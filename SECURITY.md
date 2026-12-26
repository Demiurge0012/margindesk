# Security and integration boundary

## Current release

- Public GitHub Pages serves only static HTML, CSS, and JavaScript with synthetic business records.
- There is no production credential, connected tenant, shop API, supplier account, email token, or AI provider key in this repository.
- Browser mutations stay in the `margindesk-demo-v1` localStorage entry. No remote persistence is used.
- Downloaded logs contain only synthetic demo records; review any browser extension or shared computer before use with real data.
- The app does not send mail, collect payments, create accounting transactions, order parts, update a technician schedule, or initiate dispatch messages.

## Optional language service

The Vercel serverless draft endpoint keeps provider credentials server-side and requires a private workspace access code. The static Pages deployment exposes no usable `/api/` function. `VITE_LIVE_ASSIST=false` is the default. No live provider call was made during validation; all provider paths were mocked in tests.

Before production deployment: use host secrets, real user/tenant authentication, strict per-user authorization, tenant-scoped storage, rate limits, egress restrictions, structured and redacted logs, encryption for OAuth tokens and customer records, monitored delivery, backups, explicit customer consent, and retention/deletion policies. Treat security review as a release requirement rather than relying on this demo alone.

## Live integration prerequisites

1. Start with read-only scopes and customer OAuth; do not collect passwords.
2. Reconcile imported jobs, invoices, POs, agreements, and technician records before proposing any action.
3. Require named human approval for every write or communication; retain approver, timestamp, record version, and outgoing content.
4. Never silently treat queued, sent, delivered, accepted, or paid as equivalent. Each requires evidence from the authoritative system.
5. Add idempotency, retry/dead-letter handling, rate limits, unsubscribe honoring, and conflict handling before automation.
6. Validate real shop workflow and value with a small consented pilot; synthetic values are not recovered money or guaranteed savings.
