import { expect, test, type APIRequestContext } from "@playwright/test";
import { readFile } from "node:fs/promises";

type Fixture = {
  customerUsername: string;
  orderStaffUsername: string;
  kitchenUsername: string;
  menuItemId: string;
  tableCode: string;
};

const apiBase = process.env.RESMAN_API_BASE_URL ?? "http://127.0.0.1:3000/api/v1";
const password = process.env.E2E_PASSWORD;
const fixtureFile = process.env.E2E_FIXTURE_FILE;

if (!password || !fixtureFile) {
  throw new Error("E2E_PASSWORD and E2E_FIXTURE_FILE are required");
}

async function login(request: APIRequestContext, username: string) {
  const response = await request.post("auth/login", {
    data: { username, password },
  });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.accessToken).toBeTruthy();
  return body.accessToken as string;
}

test.describe("ResMan core restaurant API flow", () => {
  test("customer order -> kitchen -> payment -> session closure", async ({ playwright }) => {
    const fixture = JSON.parse(await readFile(fixtureFile, "utf-8")) as Fixture;
    const request = await playwright.request.newContext({
      baseURL: apiBase.endsWith("/") ? apiBase : `${apiBase}/`,
      extraHTTPHeaders: { "Content-Type": "application/json" },
    });

    const customerToken = await login(request, fixture.customerUsername);
    const staffToken = await login(request, fixture.orderStaffUsername);
    const kitchenToken = await login(request, fixture.kitchenUsername);

    const forbidden = await request.get("kitchen/queue", {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(forbidden.status()).toBe(403);

    const opened = await request.post("sessions/customer/open", {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(opened.status()).toBe(201);
    const session = await opened.json();
    expect(session.status).toBe("OPEN");
    expect(session.table.code).toBe(fixture.tableCode);

    const added = await request.post("customer/session/items", {
      headers: { Authorization: `Bearer ${customerToken}` },
      data: { items: [{ menuItemId: Number(fixture.menuItemId), quantity: 1, note: "E2E test" }] },
    });
    expect(added.status()).toBe(201);
    const addedBody = await added.json();
    const itemId = String(addedBody.items?.at(-1)?.id ?? addedBody.order?.items?.at(-1)?.id);
    expect(itemId).toMatch(/^\d+$/);

    const activeOrders = await request.get("orders/active", {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    expect(activeOrders.status()).toBe(200);
    const activeBody = await activeOrders.json();
    expect(JSON.stringify(activeBody)).toContain(itemId);

    const queue = await request.get("kitchen/queue", {
      headers: { Authorization: `Bearer ${kitchenToken}` },
    });
    expect(queue.status()).toBe(200);
    expect(JSON.stringify(await queue.json())).toContain(itemId);

    for (const status of ["ACCEPTED", "IN_PREPARATION", "COMPLETED"]) {
      const updated = await request.patch(`kitchen/items/${itemId}/status`, {
        headers: { Authorization: `Bearer ${kitchenToken}` },
        data: { status },
      });
      expect(updated.status()).toBe(200);
      const body = await updated.json();
      expect(body.status).toBe(status);
    }

    const paymentRequest = await request.post("payments/customer/request", {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(paymentRequest.status()).toBe(201);
    expect((await paymentRequest.json()).status).toBe("PENDING");

    const summary = await request.get(`payments/sessions/${session.id}/summary`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    expect(summary.status()).toBe(200);
    const summaryBody = await summary.json();
    expect(summaryBody.canConfirmPayment).toBe(true);

    const confirmed = await request.post(`payments/sessions/${session.id}/confirm`, {
      headers: { Authorization: `Bearer ${staffToken}` },
      data: { paymentMethod: "CASH", transactionRef: `E2E-${Date.now()}` },
    });
    expect(confirmed.status()).toBe(201);
    const paymentBody = await confirmed.json();
    expect(paymentBody.payment.status).toBe("PAID");
    expect(paymentBody.session.status).toBe("CLOSED");
    expect(paymentBody.session.table.status).toBe("AVAILABLE");

    const profile = await request.get("auth/profile", {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    expect(profile.status()).toBe(200);
    expect((await profile.json()).role.code).toBe("ORDER_STAFF");

    await request.dispose();
  });
});
