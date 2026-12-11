# ResMan Submission Evidence

## Branch

- Submission branch: `fix/10-10-submission`
- Base: `main`
- Main is not modified or merged by this hardening workflow.

## Backend

Status: VERIFIED

Evidence on commit `3109fed9aea4e4ea773a605ff93ff9d66d7e042d`:
- Backend validation workflow: PASS
- Prisma schema validation: PASS
- Prisma client generation: PASS
- NestJS build: PASS
- Production entrypoint `start:prod` was corrected to `node dist/src/main.js` and subsequently exercised by the E2E workflow.

## Frontend

Status: VERIFIED for typecheck

- `npm ci`: PASS
- `npm run typecheck`: PASS
- Browser UI E2E is not claimed here.

## AI

Status: VERIFIED for implementation and regression tests

- Feature-based recommendation + preference inference + deterministic ranking.
- Feature matrix integrity is protected by SHA-256 lock verification.
- AI test suite: PASS.

## AI Evaluation

Status: VERIFIED as a reproducible **rule-based reference evaluation**; not human-validated ground truth.

- Dataset: 24 scenarios.
- K: 5.
- Random seed: 20261211.
- ResMan Precision@5: 0.8667.
- ResMan Hit@5: 0.9167.
- ResMan constraint violation rate: 0.0000.
- Random Precision@5: 0.3167.
- Random Hit@5: 0.7083.
- Random constraint violation rate: 0.0000.
- Popularity baseline: unavailable because the repository contains no historical menu-order count dataset.

These numbers measure agreement with explicit menu-attribute rules. They are not claims about customer satisfaction, CTR, conversion, or production accuracy.

## E2E

Status: VERIFIED

GitHub Actions run `48745643300` completed successfully.

Verified real application flow:

Customer login
→ assigned table session
→ create order item
→ Order Staff reads active order
→ Kitchen accepts/prepares/completes item
→ Customer requests payment
→ Order Staff confirms payment
→ session CLOSED
→ table AVAILABLE

Also verified: CUSTOMER access to the kitchen queue is rejected with HTTP 403.

The E2E uses a real PostgreSQL service and real NestJS application. ResMan APIs are not mocked.

## Security

Status: PARTIALLY VERIFIED

Verified through code review and E2E:
- JWT authentication.
- Permission guard / RBAC.
- DTO validation with whitelist + forbidNonWhitelisted.
- Helmet.
- Customer forbidden access to kitchen endpoint.
- No production secrets were added by this hardening work.

Not fully verified:
- exhaustive IDOR penetration testing.
- automated SQL injection/XSS security suite.
- production rate-limit/load-security testing.

## User validation

Status: NOT VERIFIED

No real-user interview or usability study was fabricated. Human validation remains a submission evidence gap.

## Production readiness

Status: NOT VERIFIED

No production traffic, monitoring, alerting, load test, or deployment evidence was added or claimed.

## Reproducibility

- AI evaluation is deterministic with a fixed random seed.
- E2E provisions an isolated PostgreSQL database in CI.
- E2E fixture credentials are generated ephemerally and masked in CI logs.
- No API keys or production credentials are committed.

## Important limitations

1. The AI reference set is rule-based, not human-validated.
2. A real popularity baseline cannot be calculated without historical order counts.
3. The current Playwright E2E is API-level; browser UI journeys are not yet verified.
4. User validation and production observability remain open.
