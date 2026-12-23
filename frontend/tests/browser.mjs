import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:" + Number(process.argv[2]);
const browser = await chromium.launch({
  channel: process.env.UI_BROWSER || "chrome",
});
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const navigate = (page, name) =>
  button(page.getByRole("navigation"), name).click();

async function register(name, email) {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin);
  await button(page, "Create account").click();
  await page.fill("input[name=name]", name);
  await page.fill("input[name=email]", email);
  await page.fill("#password", randomUUID());
  await page.click(".entry .primary");
  await page.waitForSelector(".onboard");
  return page;
}

async function testRecruiting(page) {
  await page.fill(".onboard [name=name]", "Local recruiting");
  await button(page, "Create as admin").click();
  await button(page, "New job").click();
  await page.fill("dialog [name=title]", "Developer");
  await page.fill("dialog [name=location]", "Remote");
  await button(page, "Create job").click();
  await button(page, "Add candidate").click();
  await page.fill("dialog [name=name]", "Taylor Example");
  await page.fill("dialog [name=email]", "applicant@example.test");
  await page.fill("dialog [name=skills]", "React, Python");
  await page.click("dialog .primary");
  await page.waitForSelector(".overview-row");
  await navigate(page, "Candidates");
  await button(page, "Edit Taylor Example").click();
  await page.fill("dialog [name=notes]", "QA recruiter note");
  await page.click("dialog .primary");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.reload();
  await navigate(page, "Candidates");
  await button(page, "Edit Taylor Example").click();
  assert.equal(
    await page.locator("dialog [name=notes]").inputValue(),
    "QA recruiter note",
  );
  await page.keyboard.press("Escape");
  await button(page, "Add candidate").click();
  await page.fill("dialog [name=name]", "Duplicate Example");
  await page.fill("dialog [name=email]", "applicant@example.test");
  await page.click("dialog .primary");
  await page.getByRole("dialog").getByRole("alert").waitFor();
  await page.keyboard.press("Escape");
  await navigate(page, "Jobs");
  await page.click(".jobs .card");
  await page
    .locator(".lane .card")
    .dragTo(page.locator('[data-stage="Screening"] .lanehead'));
  await page.waitForSelector('[data-stage="Screening"] .card');
  await navigate(page, "Candidates");
  const search = page.getByRole("searchbox");
  await search.fill("missing");
  await page.getByText("No matching candidates").waitFor();
  await search.fill("python");
  await page.selectOption(".stage-picker select", "Interview");
  await page.waitForSelector('.stage-picker [data-stage="Interview"]');
  await navigate(page, "AI Résumés");
  await button(page, "Add summary").click();
  const upload = page.getByLabel("Résumé PDF");
  await upload.setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("invalid"),
  });
  await button(page, "Generate AI summary").click();
  await page.getByRole("dialog").getByRole("alert").waitFor();
  const pdf = await browser.newPage();
  await pdf.setContent(
    "<p>Taylor Example built React interfaces and Django APIs for inventory reporting. Taylor maintained PostgreSQL queries, wrote Python tests, and documented deployment procedures for the engineering team.</p>",
  );
  await upload.setInputFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: await pdf.pdf(),
  });
  await pdf.close();
  const summaryResponse = page.waitForResponse(
    (r) => r.url().endsWith("/api/summary/") && r.request().method() === "POST",
    { timeout: 120000 },
  );
  await button(page, "Generate AI summary").click();
  assert.ok((await summaryResponse).ok());
  const summary = page.locator("dialog [name=summary]");
  await summary.filter({ visible: true }).waitFor();
  await page.waitForFunction(
    () => document.querySelector("[name=summary]").value.trim().length > 0,
  );
  await summary.fill("Reviewed Python experience");
  await page.click("dialog .primary");
  await page.getByText("Reviewed Python experience").waitFor();
  console.log(
    "PASS registration, organization, jobs, pipeline, search, stage and résumé edits",
  );
}

async function testInterviews(page) {
  await navigate(page, "Interviews");
  await button(page, "Calendar sync").click();
  await page.keyboard.press("Escape");
  await button(page, "Schedule interview").click();
  await page.selectOption("dialog [name=candidate]", { index: 1 });
  const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  await page.fill("dialog [name=start]", day + "T11:00");
  await button(page, "Save interview").click();
  const download = page.waitForEvent("download");
  await button(page, "Download calendar event").click();
  assert.match((await download).suggestedFilename(), /\.ics$/);
  await button(page, "Schedule interview").click();
  await page.selectOption("dialog [name=candidate]", { index: 1 });
  await page.fill("dialog [name=start]", day + "T11:00");
  await button(page, "Save interview").click();
  await page.getByRole("dialog").getByRole("alert").waitFor();
  await page.keyboard.press("Escape");
  await button(page, "Reschedule").click();
  await page.fill("dialog [name=start]", day + "T12:30");
  await button(page, "Save interview").click();
  await page.waitForSelector(".meeting .actions");
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Cancel").click();
  await page.waitForSelector('[data-status="Cancelled"]');
  await page.click(".bell");
  await page.waitForSelector(".notices details");
  await button(page, "Mark all read").click();
  await page.getByText("0 unread", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.waitForSelector(".bell:focus");
  await page.route(
    "**/api/analytics/",
    (route) =>
      route.fulfill({ status: 500, json: { detail: "Simulated outage" } }),
    { times: 1 },
  );
  await navigate(page, "Analytics");
  await page.getByText("Simulated outage").waitFor();
  assert.equal(await page.locator("#workspace .skeleton").count(), 0);
  await page.selectOption('[aria-label="Position"]', { index: 1 });
  await page.waitForSelector(".volume-bars");
  await page.selectOption('[aria-label="Chart range"]', "7");
  assert.equal(await page.locator(".volume-bars time").count(), 7);
  console.log(
    "PASS calendar, scheduling, reschedule, cancel, notifications, analytics error recovery",
  );
}

async function testTeam(page) {
  await navigate(page, "Team");
  await page.fill(".invite input[name=email]", "recruiter@example.test");
  await button(page, "Create link").click();
  const link = await page.getByLabel("Private invitation link").inputValue();
  const recruiter = await register(
    "Recruiter Example",
    "recruiter@example.test",
  );
  await recruiter.getByLabel("Invitation link").fill(link);
  await button(recruiter, "Accept invitation").click();
  await recruiter.waitForSelector(".overview-stats");
  assert.equal(await button(recruiter, "Team").count(), 0);
  await navigate(recruiter, "Jobs");
  await recruiter.waitForSelector(".jobs .card");
  assert.equal(await button(recruiter, "New job").count(), 0);
  await navigate(recruiter, "Candidates");
  await recruiter.getByText("No matching candidates").waitFor();
  await button(recruiter, "Add candidate").click();
  await recruiter.fill("dialog [name=name]", "Recruiter Candidate");
  await recruiter.fill(
    "dialog [name=email]",
    "recruiter-candidate@example.test",
  );
  await recruiter.click("dialog .primary");
  await recruiter
    .getByText("recruiter-candidate@example.test", { exact: true })
    .waitFor();
  await recruiter.selectOption(".stage-picker select", "Interview");
  await recruiter.waitForSelector('.stage-picker [data-stage="Interview"]');
  await navigate(recruiter, "AI Résumés");
  await button(recruiter, "Add summary").click();
  await recruiter.fill("dialog [name=summary]", "Reviewed candidate summary");
  await recruiter.click("dialog .primary");
  await recruiter.getByText("Reviewed candidate summary").waitFor();
  await navigate(recruiter, "Interviews");
  await button(recruiter, "Schedule interview").click();
  await recruiter.selectOption("dialog [name=candidate]", { index: 1 });
  const day = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  await recruiter.fill("dialog [name=start]", day + "T14:30");
  await button(recruiter, "Save interview").click();
  await recruiter.waitForSelector(".meeting");
  await page.reload();
  await navigate(page, "Candidates");
  await page
    .getByText("recruiter-candidate@example.test", { exact: true })
    .waitFor();
  await navigate(page, "Team");
  const role = page.getByLabel("Role for Recruiter Example");
  for (const next of ["Admin", "Recruiter"]) {
    page.once("dialog", (dialog) => dialog.accept());
    const changed = page.waitForResponse(
      (r) => r.url().endsWith("/api/team/") && r.request().method() === "PATCH",
    );
    await role.selectOption(next);
    assert.ok((await changed).ok());
    await recruiter.reload();
    await recruiter.waitForSelector(".overview h1");
    assert.equal(
      await button(recruiter, "Team").count(),
      next === "Admin" ? 1 : 0,
    );
  }
  page.once("dialog", (dialog) => dialog.accept());
  await button(
    page.locator(".member").filter({ hasText: "Recruiter Example" }),
    "Remove",
  ).click();
  await role.waitFor({ state: "detached" });
  await recruiter.reload();
  await recruiter.waitForSelector(".onboard");
  assert.equal(
    await recruiter.getByText("Local recruiting", { exact: true }).count(),
    0,
  );
  await button(recruiter, "Sign out").click();
  await recruiter.waitForSelector("#password");
  await page.click(".theme-switch");
  await page.reload();
  await page.waitForSelector(".overview-row");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await button(page, "Create or join").click();
  await page.fill(".onboard [name=name]", "Second workspace");
  await button(page, "Create as admin").click();
  await button(page, "New job").waitFor();
  assert.equal(await page.locator(".overview-row").count(), 0);
  await page.selectOption('[aria-label="Switch organization"]', {
    label: "Local recruiting",
  });
  await page.waitForSelector(".overview-row");
  console.log(
    "PASS invitations, recruiter controls, theme persistence and workspace isolation",
  );
}

async function testRecoveryAndScale(page) {
  await page.route(
    "**/api/candidates/",
    (route) =>
      route.fulfill({ status: 503, json: { detail: "Test interruption" } }),
    { times: 1 },
  );
  await page.reload();
  await page.getByText("Test interruption").waitFor();
  assert.equal(await page.locator(".overview-stats").count(), 0);
  await page.route(
    "**/api/candidates/",
    async (route) => {
      const response = await route.fetch();
      const [candidate] = await response.json();
      const stages = ["Applied", "Screening", "Interview", "Offer", "Hired"];
      await route.fulfill({
        json: Array.from({ length: 1000 }, (_, index) => ({
          ...candidate,
          id: index + 1,
          name: "Fixture " + String(index).padStart(4, "0"),
          stage: stages[index % stages.length],
        })),
      });
    },
    { times: 1 },
  );
  await button(page, "Retry").click();
  await page.waitForSelector(".overview-row");
  for (const [name, selector, limit] of [
    ["Pipeline", ".lane .card", 60],
    ["AI Résumés", ".summary-grid article", 24],
  ]) {
    await navigate(page, name);
    await page.waitForSelector(selector);
    assert.equal(await page.locator(selector).count(), limit);
    await page.locator(".show-more").first().click();
    assert.ok((await page.locator(selector).count()) > limit);
    await page.getByRole("searchbox").fill("Fixture 0000");
    await page.getByText("Fixture 0000", { exact: false }).first().waitFor();
    assert.equal(await page.locator(selector).count(), 1);
  }
  await page.reload();
  await page.waitForSelector(".overview-row");
  console.log(
    "PASS initial load retry, 1,000-candidate rendering and full-list search",
  );
}

async function testLayout(page) {
  for (const theme of ["dark", "light"]) {
    if (theme === "light") await page.click(".theme-switch");
    for (const [name, selector] of Object.entries({
      Dashboard: ".overview-stats",
      Pipeline: ".board",
      Candidates: ".directory",
      Jobs: ".jobs",
      Interviews: ".day-grid",
      Analytics: ".volume-bars",
      "AI Résumés": ".summary-grid",
      Team: ".invite",
    })) {
      await navigate(page, name);
      await page.waitForSelector(selector);
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert.equal(overflow, 0, theme + " " + name + " " + width);
      }
    }
  }
  console.log("PASS 96 responsive checks across eight views and two themes");
}
try {
  const page = await register("Admin Example", "admin@example.test");
  await testRecruiting(page);
  await testInterviews(page);
  await testTeam(page);
  await testRecoveryAndScale(page);
  await testLayout(page);
  await page.route("**/api/auth/refresh/", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  await page.reload();
  await page.locator(".sidebar-placeholder").waitFor();
  await page.waitForSelector(".overview-stats");
  await button(page, "Sign out").click();
  await page.waitForSelector("#password");
  await page.reload();
  await page.locator(".entry [role=status]").waitFor();
  await page.fill("input[name=email]", "admin@example.test");
  await page.fill("#password", "incorrect-password");
  await page.click(".entry .primary");
  await page.getByRole("alert").waitFor();
  assert.equal(await page.inputValue("#password"), "incorrect-password");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
