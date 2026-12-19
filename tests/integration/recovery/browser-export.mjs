import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const { bound } = JSON.parse(await readFile(".local-users.private.json", "utf8"));
const browser = await chromium.launch();
const context = await browser.newContext({ acceptDownloads: true });
try {
  const page = await context.newPage();
  const downloads = [];
  page.on("download", download => downloads.push(download.suggestedFilename()));
  await page.goto("http://127.0.0.1:5173");
  await page.locator("input[type=email]").fill(bound.email);
  await page.locator("input[type=password]").fill(bound.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.locator(".lc-app-shell").waitFor();
  await page.locator(".lc-sidebar-nav button").filter({ hasText: "Export" }).click();
  const filing = page.locator(".exp-summary-row").filter({
    has: page.getByText("RAW ID FO-SYNTHETIC-RECOVERY", { exact: true }),
  });
  await filing.getByRole("button", { name: /open-detail/ }).click();
  await page.locator(".exp-source-select").nth(1).selectOption("AEP-SYNTHETIC-RECOVERY-DAMAGED");
  const outcome = Promise.race([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/export" &&
      response.request().method() === "POST", { timeout: 5000 }).then(response => response.status()),
    page.waitForEvent("download", { timeout: 5000 }).then(() => "downloaded"),
  ]);
  await page.getByRole("button", { name: "Combined PDF", exact: true }).click();
  assert.equal(await outcome, 400);
  await page.getByText("STATUS:FAILED", { exact: true }).waitFor({ timeout: 5000 });
  assert.deepEqual(downloads, []);
} finally {
  await browser.close();
}
