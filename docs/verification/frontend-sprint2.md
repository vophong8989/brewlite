# Frontend Sprint 2 R3 – minh chứng kiểm thử local

Base: main after PR #16, plus backend and docs from PR #17 (V2.7). This PR changes web, local Compose, E2E and documentation only; no backend changes. The baseline must include PR #17 (V2.7); CI and review are still required.

## Scope

| Requirement | Implementation in R3 |
|---|---|
| FR-01 | Keep menu, loading, retry, images and existing regression tests. |
| FR-02 | Category filter in browser only; no price filter or backend query. |
| FR-03 | Product detail, sizes, toppings, quantity and note. |
| FR-04 | Cart in localStorage, update/remove, provisional totals. |
| FR-05 | Registration, login, logout; JWT in sessionStorage, UI role gates; API authoritative. |
| FR-06 | Submit only API fields, never price; retain cart on error; no automatic retry. |
| FR-07 | Mock payment; persist key/body per user/order in localStorage; replay after lost response, new key after confirmed decline. |
| FR-08 | Order confirmation/detail and history. |
| FR-09 | Poll detail 5 seconds after each response; stop at terminal state or unmount; staff adjacent transitions. |
| NFR-04 | Responsive pages; existing manifest retained; 375 px cart width verified, not a full PWA/device audit. |
| NFR-05 | Compose local demo verified; no deployment claim. |
| NFR-06 | 12 prior Jest tests + 9 new Jest tests; Playwright R3 smoke passed locally. |

## Run locally

Use Node 22 and Docker Desktop. Use the local demo instructions in the [root README](../../README.md) to generate `.env.demo` with random local passwords. From repository root use `docker compose --env-file .env.demo -p <project> up -d --build`. The database is not published. The API and web bind to loopback only. The demo enables simulated declines; production must disable simulation and use HTTPS. Do not commit `.env.demo`. Credentials printed by neither test nor installer; read locally from this file for demo login. Use the same compose project and env file with `down` to stop without deleting data.

For web lint/tests/build run `npm ci`, `npm run lint`, `npm test`, `npm run build` from `apps/web` with `NEXT_PUBLIC_API_URL` set to the browser-visible URL. Set `NEXT_PUBLIC_ALLOW_SIMULATE=true` only for local demo. Run the Playwright smoke with a separately installed `playwright` package and Chromium; the trial script installs it outside repository dependencies. Use Playwright 1.51.1 for reproduction of the recorded run. Tests use a dedicated demo DB, unique customer and staff seed. Re-running consumes demo stock; use a fresh trial if needed.

## Evidence status — 02/12/2026 (local time UTC+7)

| Evidence | Observed result |
|---|---|
| Backend V2.7, 01/12/2026 | 301 regression + 17 PostgreSQL integration = 318/318 PASS (prior run; not rerun here). |
| Initial frontend trial, 23:18–23:22 | npm ci, lint, 21/21 Jest (2 suites), Next.js production build and TypeScript PASS. |
| Same trial | API and web Docker images built; DB/API healthy; HTTP smoke PASS. |
| Initial E2E and R2 | Stopped on locator errors (duplicate Email label; exact quantity label timeout). |
| R3, 23:56–23:57 | Existing Compose and HTTP smoke PASS; patch verification PASS; all four E2E smoke groups PASS. |

Source logs: `Phong-Sprint2-20261202-231845-096.txt` and `Phong-Sprint2-R3-20261202-235647-615.txt` (local evidence retained by the group). The following is the successful R3 excerpt; no credentials or tokens included:

```text
EXISTING COMPOSE AND HTTP SMOKE PASS
R3 E2E PATCH VERIFIED - APPLICATION SOURCE UNCHANGED
PASS menu/detail/cart/reload/mobile width
PASS guest login/register/cart return/create PENDING
PASS lost response/replay exact key/402/new key/SUCCESS
PASS RBAC/history/staff workflow/5s polling/terminal stop
E2E SMOKE PASS
PHONG SPRINT2 R3 E2E PASS - REVIEW REQUIRED
```

[Backend evidence](integrated-v2.7/README.md) · [E2E script](../../tests/e2e/smoke.cjs). Node 24.22.1/npm 11.19.1 on Windows, Docker 29.9.2, Node 22 container images, Next.js 16.4.6, Playwright 1.51.1 with Chromium. Application files were not changed between initial trial and R3; the corrections were to E2E selectors. 339 prior backend/frontend tests plus one browser smoke scenario (four groups), not a claim of exhaustive SRS coverage. CI, review, deployment and production security remain unverified by these logs.

## Remaining limitations

FR-10/11/12/13 not implemented. FR-02 price filter remains optional. Login session in sessionStorage is accessible to same-origin scripts; avoid XSS and never log tokens. Cart and payment-attempt metadata persist locally; no password/token in localStorage. The uncertain create-order response requires manual history check; backend does not provide order-creation idempotency. Payment retry uses same key/body; 422 or 409 requires review of order state rather than generating a new key automatically. Production CD, security review, deploy and demo recording require separate actual verification. Staff queue refresh is manual. No offline ordering.
