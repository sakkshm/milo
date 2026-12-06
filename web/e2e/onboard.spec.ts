import { expect, test } from "@playwright/test";
import { fileURLToPath } from "url";
import path from "path";

const here = path.dirname(fileURLToPath(import.meta.url));
const resume = path.join(here, "fixtures", "resume.pdf");

test("onboarding PDF to matches to dossier", async ({ page }) => {
  await page.goto("/onboard");
  await expect(
    page.getByRole("heading", { name: "Start with your resume." }),
  ).toBeVisible();

  await page.setInputFiles('input[type="file"]', resume);
  await expect(page.getByTestId("resume-text")).not.toBeEmpty({ timeout: 15_000 });
  await expect(page.getByTestId("name")).toHaveValue("Asha Rao");
  await expect(page.getByTestId("email")).toHaveValue("asha@example.com");
  await expect(page.getByPlaceholder("B.Tech Computer Science, VIT")).toHaveValue(
    "VIT Vellore, B.Tech Computer Science 2022 - 2026",
  );
  await expect(page.getByPlaceholder("Acme Labs, Intern")).toHaveValue("Acme Labs");
  await expect(page.getByPlaceholder("https://linkedin.com/in/you")).toHaveValue(
    "linkedin.com/in/asha",
  );

  await page.getByRole("combobox", { name: "Target role" }).selectOption("Backend/Systems");
  await page.getByRole("combobox", { name: "Experience" }).selectOption("1-3y");
  await page.getByRole("button", { name: "Bengaluru", exact: true }).click();
  await page.getByRole("button", { name: "Fintech", exact: true }).click();

  await page.getByRole("button", { name: "See matches" }).click();
  await page.waitForURL("**/matches", { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Startups worth a note." })).toBeVisible();
  const cards = page.locator(".match-card");
  await expect(cards.first()).toBeVisible({ timeout: 15_000 });
  expect(await cards.count()).toBeGreaterThan(0);

  await cards.first().getByRole("link", { name: "View dossier" }).click();
  await page.waitForURL("**/startup/*", { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Why you fit" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Open roles" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Email transparency" })).toBeVisible();
});
