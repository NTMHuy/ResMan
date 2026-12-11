# ResMan Final Quality Report

## Scope

This report evaluates the repository after the `fix/10-10-submission` hardening work. It intentionally distinguishes verified evidence from static review and remaining gaps.

## Final status matrix

| Area | Status | Evidence | Remaining risk |
|---|---|---|---|
| Backend | VERIFIED | Prisma validate/generate + Nest build PASS; E2E starts production build | No production deployment evidence |
| Frontend | VERIFIED | npm ci + typecheck PASS | Browser UI E2E not verified |
| Database | VERIFIED / PARTIALLY VERIFIED | CI migrations applied to isolated PostgreSQL; transactional services reviewed | Full production concurrency/load testing absent |
| AI | VERIFIED | Recommendation pipeline + AI tests PASS | Not a neural/LLM model; production feedback loop absent |
| AI Evaluation | VERIFIED (rule-based) | 24 scenarios, Precision@5 0.8667, Hit@5 0.9167, constraint violation 0 | No human-validated relevance labels; no real popularity data |
| E2E | VERIFIED | Playwright run 48745643300 PASS | API-level, not browser UI |
| Security | PARTIALLY VERIFIED | JWT/RBAC/validation/Helmet + 403 authorization E2E | No exhaustive penetration suite |
| CI/CD | VERIFIED | Backend, frontend, AI and E2E workflows pass on verified commit | Production deployment pipeline absent |
| Documentation | VERIFIED | Evidence report + E2E/AI docs updated | Some historical analysis docs may still contain dated snapshots |
| User validation | NOT VERIFIED | No fabricated evidence | Real users/interviews still needed |
| Production readiness | NOT VERIFIED | No traffic/monitoring evidence | Observability, load testing, deployment hardening remain |

## AI evaluation result

| Method | Precision@5 | Hit@5 | Constraint violation |
|---|---:|---:|---:|
| ResMan | 0.8667 | 0.9167 | 0.0000 |
| Random | 0.3167 | 0.7083 | 0.0000 |
| Popularity | N/A | N/A | N/A |

Reference sets are rule-based and explicitly labelled as such. Popularity is N/A because no historical order-count dataset exists in the repository.

## E2E result

PASS on GitHub Actions run `48745643300`.

Flow:

`Customer → session → order → Order Staff → Kitchen → payment request → payment confirmation → CLOSED session → AVAILABLE table`.

The E2E also checks CUSTOMER → `/kitchen/queue` returns HTTP 403.

## Key fixes discovered by verification

1. Corrected `backend/package.json` production entrypoint from `dist/main.js` to `dist/src/main.js`. The E2E workflow exposed this real startup defect.
2. Added isolated PostgreSQL E2E fixture seeding.
3. Added Playwright core API E2E coverage.
4. Added 24-scenario recommendation evaluation.
5. Added deterministic Random baseline.
6. Added conditional real Popularity baseline support without inventing historical data.
7. Added evaluation metric tests.
8. Added CI execution of the evaluation.
9. Updated stale E2E documentation.
10. Added submission evidence documentation.

## Honest score

### Conservative lecturer
8.5/10

### Realistic lecturer
8.8/10

### Strict AI/software lecturer
8.5/10

### Potential after remaining evidence gaps are closed
9.2–9.4/10

## Why this is not 10/10

- No human-validated recommendation relevance dataset.
- No real popularity baseline.
- No real-user validation.
- No production monitoring/traffic evidence.
- Browser UI E2E is still separate from API E2E.

These are evidence gaps, not reasons to add another AI model.

## Recommended next actions

1. Run 5–10 real user recommendation sessions and record relevance/selection.
2. Capture real order history and add a popularity baseline.
3. Add browser-level Expo Web E2E only after the UI flow is stable.
4. Add production observability and load/security testing if deployment is part of the grading scope.
