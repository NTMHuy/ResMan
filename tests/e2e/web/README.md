# Playwright E2E

> **Status:** Core API E2E implemented and verified in GitHub Actions.

## Current verified flow

`tests/e2e/web/core-restaurant-flow.spec.ts` uses Playwright's APIRequestContext against a real NestJS/PostgreSQL instance:

Customer login
→ customer opens assigned table session
→ customer creates order item
→ Order Staff reads active order
→ Kitchen Staff processes item
→ Customer requests payment
→ Order Staff confirms payment
→ session closes and table becomes AVAILABLE

The test also verifies that a CUSTOMER token receives HTTP 403 from the kitchen queue endpoint.

This is an **API-level E2E test**, not a browser-UI test. No ResMan API is mocked.

## CI environment

.github/workflows/e2e-validation.yml provisions:

- PostgreSQL 16 service container
- Prisma migrations
- normal application seed
- isolated E2E users/table/menu fixture
- NestJS production build
- Playwright Chromium

Cloudinary is configured with non-production placeholder values only so the application can boot. The E2E flow does not call Cloudinary upload/delete endpoints.

## Local prerequisites

Create a backend `.env` with a real PostgreSQL database and the required application configuration, then:

```bash
cd backend
npm install
npm run prisma:migrate:deploy
npm run db:seed
```

For an isolated E2E run, provide:

```bash
E2E_PASSWORD=<temporary-password>
E2E_TABLE_CODE=E2E-LOCAL-01
E2E_FIXTURE_FILE=/tmp/resman-e2e-fixture.json
npm run db:e2e-seed
```

Then start the backend and run:

```bash
RESMAN_API_BASE_URL=http://127.0.0.1:3000/api/v1 \
E2E_PASSWORD=<temporary-password> \
E2E_FIXTURE_FILE=/tmp/resman-e2e-fixture.json \
npx playwright test tests/e2e/web/core-restaurant-flow.spec.ts
```

## Remaining UI coverage

Browser-level UI journeys are still separate work. They should only be marked verified after actual Expo Web UI tests are added and executed against the real frontend.
