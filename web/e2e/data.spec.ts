import { expect, test } from "@playwright/test";

test("data page shows live counts", async ({ page, request }) => {
  const res = await request.get("/api/data/status");
  expect(res.ok()).toBeTruthy();
  const status = await res.json();
  expect(status.startups).toBeGreaterThan(0);
  expect(status.active_jobs).toBeGreaterThan(0);

  await page.goto("/data");
  await expect(
    page.getByRole("heading", { name: "Where the jobs come from." }),
  ).toBeVisible();
  await expect(
    page.getByText(`${status.startups} startups,`, { exact: false }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Paytm", { exact: true })).toBeVisible();
  await expect(
    page.getByText("MX and published inbox checks only", { exact: false }),
  ).toBeVisible();
});
