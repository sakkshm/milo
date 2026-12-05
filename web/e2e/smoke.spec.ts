import { expect, test } from "@playwright/test";

test("api is healthy and onboarding route loads", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.ok()).toBeTruthy();
  expect(await health.json()).toEqual({ status: "ok" });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Start with your resume." }),
  ).toBeVisible();
});
