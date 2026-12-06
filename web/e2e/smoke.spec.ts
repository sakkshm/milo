import { expect, test } from "@playwright/test";

test("landing loads and login leads to onboarding", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find the founder. Write the note. Track the reply." }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Log in to start" }).click();
  await page.waitForURL("**/login", { timeout: 15_000 });
  await page.getByTestId("login-name").fill("Asha Rao");
  await page.getByTestId("login-email").fill("login-test@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/onboard", { timeout: 15_000 });
  await expect(page.getByTestId("name")).toHaveValue("Asha Rao");
  await expect(page.getByTestId("email")).toHaveValue("login-test@example.com");
});

test("api is healthy", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(health.ok()).toBeTruthy();
  expect(await health.json()).toEqual({ status: "ok" });
});
