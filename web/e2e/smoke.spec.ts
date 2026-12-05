import { expect, test } from "@playwright/test";

test("app shell loads and the API is healthy", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.ok()).toBeTruthy();
  expect(await health.json()).toEqual({ status: "ok" });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find the founder. Write the note. Track the reply." }),
  ).toBeVisible();
  await expect(page.getByTestId("api-status")).toHaveText("API connected");
});
