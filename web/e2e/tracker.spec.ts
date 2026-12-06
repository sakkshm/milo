import { expect, test, type Page } from "@playwright/test";
import fs from "fs";

const EMAIL = "tracker-test@example.com";

const PROFILE = {
  name: "Asha Rao",
  email: EMAIL,
  resume_text:
    "B.Tech Computer Science. Backend engineer based in Bengaluru. Built a FastAPI service with PostgreSQL and Docker for a fintech client. Skills: Python, FastAPI, PostgreSQL, Docker, Redis. Looking for backend and systems roles at Indian startups.",
  profile: {
    education: "B.Tech Computer Science",
    companies: [],
    skills: ["Python", "FastAPI", "PostgreSQL"],
    interests: ["Fintech"],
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

test("tracker round trip, notes, reply, csv", async ({ page, request }) => {
  const created = await request.post("/api/profiles", { data: PROFILE });
  expect(created.ok()).toBeTruthy();
  const { id: userId } = await created.json();

  const saved = await request.post("/api/outreach", {
    data: {
      user_id: userId,
      startup_id: "paytm",
      subject: "Quick note",
      body: "Hi there. This is a test note body for the tracker round trip.",
      tone: "direct",
      status: "contacted",
    },
  });
  expect(saved.ok()).toBeTruthy();

  await loginAs(page, userId);
  await page.goto("/tracker");
  const contacted = page.getByRole("region", { name: "Contacted" });
  await expect(contacted.getByText("Paytm")).toBeVisible({ timeout: 15_000 });

  await contacted.locator(".tracker-card").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Notes").fill("Called, asked to send work samples.");
  await dialog.getByRole("button", { name: "Save notes" }).click();
  await dialog.getByRole("button", { name: "replied", exact: true }).click();

  const replied = page.getByRole("region", { name: "Replied" });
  await expect(replied.getByText("Paytm")).toBeVisible({ timeout: 15_000 });

  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("csv-download").click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  const text = fs.readFileSync(path!, "utf8");
  expect(text).toContain("startup,founder,role,score,status,first_sent,followup_due,notes");
  expect(text).toContain("Paytm");
});
