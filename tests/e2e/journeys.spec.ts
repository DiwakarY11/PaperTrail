import { test, expect } from "@playwright/test";
test("direct access keeps demo changes isolated by browser", async ({
  page,
  browser,
  baseURL,
}) => {
  const other = await browser.newContext({ baseURL });
  try {
    const result = await page.goto("/orders/PT-1003");
    expect(result?.status()).toBe(200);
    expect(result?.headers()["www-authenticate"]).toBeUndefined();
    const update = await page.request.post("/api/orders/PT-1003/actions", {
      data: { action: "ADVANCE", actor: "Demo visitor", version: 0 },
    });
    expect(update.status()).toBe(200);
    const lookup = {
      data: { reference: "PT-1003", email: "mei.tanaka@example.com" },
    };
    expect(
      (await (await page.request.post("/api/tracking", lookup)).json()).stage,
    ).toBe("DOCS_CHECKED");
    const visitor = await other.newPage();
    await visitor.goto("/orders/PT-1003");
    await expect(visitor.locator(".timeline")).not.toContainText(
      "Demo visitor",
    );
    expect(
      (await (await other.request.post("/api/tracking", lookup)).json()).stage,
    ).toBe("RECEIVED");
  } finally {
    await other.close();
  }
});
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && !msg.text().includes("404 (Not Found)"))
      throw new Error(msg.text());
  });
});
test("dashboard, responsive layouts and combined filters", async ({ page }) => {
  await page.goto("/");
  for (const value of [
    /Open orders\s*11/,
    /Late\s*4/,
    /At risk\s*4/,
    /On hold\s*2/,
    /Delivered\s*1/,
  ])
    await expect(page.getByRole("button", { name: value })).toBeVisible();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(12);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 920 });
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({ path: "test-results/dashboard-" + width + ".png" });
  }
  await page.getByRole("button", { name: /Late/ }).click();
  await expect(rows).toHaveCount(4);
  await page.getByLabel("Stage", { exact: true }).selectOption("ON_HOLD");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("PT-1009");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("searchbox").fill("priya");
  await expect(rows).toHaveCount(2);
});
test("advance, hold, resume and verify persistent history", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("PT-1001", { exact: true }).click();
  await page.getByLabel("Operator name").fill("Sam");
  const click = (name: string) => page.getByRole("button", { name }).click();
  await click("Mark as issued");
  await click("Put on hold");
  await page.getByLabel("Hold reason").fill("Private scan issue");
  await click("Confirm hold");
  await click("Resume processing");
  await expect(
    page.getByRole("button", { name: "Mark as delivered" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".timeline li")).toHaveCount(4);
  await expect(page.locator(".timeline")).toContainText("Private scan issue");
  await expect(page.locator(".timeline")).toContainText(
    "Sam resumed processing",
  );
  await expect(page.getByLabel("Operator name")).toHaveValue("Sam");
  await page.screenshot({ path: "test-results/order.png" });
  page.once("dialog", (dialog) => dialog.accept());
  await click("Mark as delivered");
  await expect(page.getByText("Order complete")).toBeVisible();
  await page.getByText("Today’s priorities").click();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await expect(page.locator("tbody")).not.toContainText("PT-1001");
  await page.getByLabel("Open PT-1009").click();
  await expect(page.getByText(/No reason recorded/)).toBeVisible();
});
test("customer lookup, privacy and generic rejection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/track");
  const track = async (ref: string, email: string) => {
    await page.getByLabel("Order reference").fill(ref);
    await page.getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "Track order" }).click();
  };
  await track(" pt-1003 ", "MEI.Tanaka@example.com");
  await expect(page.getByText("12 Jan 2027")).toBeVisible();
  await page.screenshot({ path: "test-results/track.png" });
  await track("PT-1004", "lucas.pereira@example.com");
  await expect(
    page.getByText("Temporarily paused", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /Passport scan unreadable|Activity history|Operator name|On track/,
  );
  await track("PT-1009", "owen.clarke@example.com");
  await expect(page.getByText(/taking longer/)).toBeVisible();
  await track("PT-1003", "lucas.pereira@example.com");
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "couldn't find",
  );
  await expect(page.getByText(/taking longer/)).toHaveCount(0);
});
