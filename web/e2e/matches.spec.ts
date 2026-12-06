import { expect, test, type Page } from "@playwright/test";

const PROFILE = {
  name: "Asha Rao",
  email: "matches-test@example.com",
  resume_text:
    "B.Tech Computer Science. Backend engineer based in Bengaluru. Built a FastAPI service with PostgreSQL and Docker for a fintech client. Skills: Python, FastAPI, PostgreSQL, Docker, Redis. Looking for backend and systems roles at Indian startups.",
  profile: {
    education: "B.Tech Computer Science",
    companies: [],
    skills: ["Python", "FastAPI", "PostgreSQL"],
    interests: ["Fintech", "SaaS"],
    target_role: "Backend/Systems",
    experience: "1-3y",
    cities: ["Bengaluru"],
    stages: [],
    links: { github: "", portfolio: "", linkedin: "" },
  },
};

async function loginAs(page: Page, userId: string) {
  await page.addInitScript(
    ({ uid, prof }) => {
      localStorage.setItem("milo.user_id", uid);
      localStorage.setItem("milo.profile", JSON.stringify(prof));
    },
    { uid: userId, prof: PROFILE },
  );
}

test("matches filters, sort, and keyboard", async ({ page, request }) => {
  const created = await request.post("/api/profiles", { data: PROFILE });
  expect(created.ok()).toBeTruthy();
  const { id: userId } = await created.json();
  await loginAs(page, userId);

  await page.goto("/matches");
  const cards = page.locator(".match-card");
  await expect(cards.first()).toBeVisible({ timeout: 15_000 });
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);

  await page.getByLabel("City").selectOption("Bengaluru");
  await expect(cards.first()).toBeVisible({ timeout: 15_000 });
  const filtered = await cards.count();
  expect(filtered).toBeGreaterThan(0);
  expect(filtered).toBeLessThanOrEqual(total);

  await page.getByLabel("Search").fill("no-such-startup-xyz");
  await expect(cards).toHaveCount(0, { timeout: 15_000 });
  await expect(
    page.getByText("No startups match these filters."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards.first()).toBeVisible({ timeout: 15_000 });

  await page.getByLabel("Sort").selectOption("Name");
  await expect
    .poll(() => cards.first().locator("h2").innerText(), { timeout: 15_000 })
    .toMatch(/^atlan/i);

  await page.keyboard.press("j");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/startup/*", { timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Why you fit" }),
  ).toBeVisible();
});
