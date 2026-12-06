import { expect, test, type Page } from "@playwright/test";

const EMAIL = "compose-test@example.com";
const STARTUP = "paytm";

const PROFILE = {
  name: "Asha Rao",
  email: EMAIL,
  resume_text:
    "B.Tech Computer Science. Backend engineer based in Bengaluru. Built a FastAPI service with PostgreSQL and Docker for a fintech client. Skills: Python, FastAPI, PostgreSQL, Docker, Redis. Looking for backend and systems roles at Indian startups.",
  profile: {
    education: "B.Tech Computer Science",
    companies: [],
    skills: ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis"],
    interests: ["Fintech"],
    target_role: "Backend/Systems",
    experience: "1-3y",
    cities: ["Bengaluru"],
    stages: ["Series A"],
    links: { github: "https://github.com/asha", portfolio: "", linkedin: "" },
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

test("compose edit, bad token block, test link, mark contacted", async ({
  page,
  request,
}) => {
  const created = await request.post("/api/profiles", { data: PROFILE });
  expect(created.ok()).toBeTruthy();
  const { id: userId } = await created.json();
  await loginAs(page, userId);

  await page.goto(`/compose/${STARTUP}`);
  const subject = page.getByTestId("compose-subject");
  const body = page.getByTestId("compose-body");
  await expect(subject).not.toBeEmpty({ timeout: 15_000 });
  await expect(body).not.toBeEmpty({ timeout: 15_000 });
  await expect(page.getByTestId("lint-ok")).toBeVisible({ timeout: 15_000 });

  await body.fill(`${await body.inputValue()} Zephyr Quantico visited Mars.`);
  await expect(page.getByTestId("blocked-tokens")).toContainText("Zephyr", {
    timeout: 15_000,
  });

  await page.reload();
  await expect(page.getByTestId("compose-body")).not.toBeEmpty({ timeout: 15_000 });
  await expect(page.getByTestId("lint-ok")).toBeVisible({ timeout: 15_000 });

  const href = await page.getByTestId("send-gmail").getAttribute("href");
  expect(href).toBeTruthy();
  const url = new URL(href!);
  expect(url.searchParams.get("to")).toBe(EMAIL);
  expect(url.searchParams.get("su")).toMatch(/^\[TEST TO: .* at .*]/);
  expect(href).not.toContain("founder@");

  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible({ timeout: 15_000 });

  await page.getByTestId("confirm-opened").click();
  await page.getByTestId("confirm-sent").click();
  await expect(page.getByText("Marked as contacted.")).toBeVisible({
    timeout: 15_000,
  });
});
