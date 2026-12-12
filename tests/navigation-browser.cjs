"use strict";
// Synthetic browser-only notebook. All network requests are intercepted.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const origin = "http://127.0.0.1:45898";
const assets = new Set(["index.html", "antibodies.js", "surgeries.js", "editor.js", "sections.js", "app.js", "styles.css", "navigation.js", "navigation.css", "record-index.js",
  "workspace-sync.js", "backup.js", "media.js", "persistence.js"]);

async function run() {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1320, height: 830 }, serviceWorkers: "block" });
    context.setDefaultTimeout(7000);
    context.on("page", page => page.on("pageerror", error => { errors.push(error.message); console.error(error.message); }));
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      const name = url.pathname.slice(1) || "index.html";
      if (url.origin !== origin || !assets.has(name)) {
        if (url.origin === origin && ["config.js", "favicon.ico"].includes(name)) return route.fulfill({ status: 204 });
        errors.push(`Unexpected request ${url.origin}${url.pathname}`);
        return route.abort();
      }
      return route.fulfill({
        contentType: name.endsWith("js") ? "application/javascript" : name.endsWith("css") ? "text/css" : "text/html",
        body: fs.readFileSync(path.join(root, name), "utf8").replace(/<link rel="preconnect"[^>]*>/g, ""),
      });
    });
    const page = await context.newPage();
    const el = selector => page.locator(selector);
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Fits viewport");
    const capture = async name => {
      await fits();
      if (process.env.NAVIGATION_SCREENSHOTS) await page.screenshot({ path: path.join(process.env.NAVIGATION_SCREENSHOTS, name + ".png") });
    };
    await page.goto(origin);
    await el("[data-section-nav]").waitFor();
    await page.evaluate(async () => {
      taxonomy.sections = [
        { id: "a", name: "In-vivo Experiments", columns: [
          { ...BUILTIN_COLUMNS.startDate, label: "Date" }, { id: "field-note", label: "Reviewer", kind: "custom", type: "text" }] },
        { id: "b", name: "Histology", columns: defaultColumns() },
        { id: "empty", name: "Empty", columns: [] },
        { id: "old", name: "Removed section", columns: [], deletedAt: now() },
      ];
      saveTaxonomy();
      const records = [
        { id: "one", title: "Cedar entry", sectionId: "a", project: "Cedar", customFields: { "field-note": "TAM" } },
        { id: "two", title: "Maple entry", sectionId: "b", project: "Maple" },
        { id: "three", title: "Needs section", sectionId: "missing", project: "Cedar", customFields: { legacy: "old value" } },
        { id: "four", title: "Archived entry", sectionId: "old" },
        { id: "ref", recordType: "antibody", title: "Reference A", project: "Cedar" },
        { id: "card", recordType: "surgery", title: "Surgery A", project: "Cedar" },
        { id: "other", recordType: "surgery", title: "Surgery B", project: "Maple" },
      ];
      await replaceAllExperiments(normalizeBackupRecords(records));
      await loadExperiments();
      await route();
    });
    assert.equal(await el(".experiment-row").count(), 2);
    assert.equal(await el("[data-navigation-section=unassigned] span").textContent(), "1");
    await capture("desktop");
    await el("[data-navigation-section='section:a']").click();
    await el("[data-action=manage-fields]").first().click();
    const manager = el("[data-manage-fields]");
    await manager.locator("[data-field-name]").nth(1).fill("Owner");
    await manager.locator("[data-field-show]").nth(1).uncheck();
    await manager.locator("[data-move='-1']").nth(1).click();
    await manager.locator("[data-suggestion]").filter({ hasText: "Status" }).click();
    await manager.locator("[data-suggestion]").filter({ hasText: "Sample ID" }).click();
    await capture("fields");
    await manager.locator("[type=submit]").click();
    await el("[data-manage-fields]").waitFor({state: "detached"});
    await page.reload();
    await el("[data-section-nav]").waitFor();
    await el("[data-navigation-section='section:a']").click();
    const columns = await page.evaluate(() => sections()[0].columns);
    assert.equal(columns[0].id, "field-note");
    assert.equal(columns[0].label, "Owner");
    assert.equal(columns[0].hidden, true);
    assert.equal(columns[2].field, "status");
    assert.notEqual(columns[3].id, "field-sample-id");
    assert.doesNotMatch(await el(".experiments-table").innerText(), /TAM/);
    await el("[data-action=manage-fields]").first().click();
    await manager.locator("[data-field-show]").first().check();
    await manager.locator("[type=submit]").click();
    await el("[data-manage-fields]").waitFor({state:"detached"});
    assert.match(await el(".experiments-table").innerText(), /TAM/);
    console.log("PASS stable IDs, hidden fields, restore, rename, reorder and optional suggestions");
    await el("[data-navigation-section=unassigned]").click();
    await el(".zn-missing a").click();
    await el("[data-reassign] select").selectOption("a");
    await el("[data-reassign] button").click();
    await el("[data-reassign]").waitFor({state:"detached"});
    const restored = await page.evaluate(() => getExperiment("three"));
    assert.equal(restored.sectionId, "a");
    assert.equal(restored.customFields.legacy, "old value");
    await el("a[title='Back to sections']").click();
    await el("[data-project-filter]").selectOption("Cedar");
    await el(".row-link[href='#/record/one']").click();
    await el("[data-record-project]").fill("");
    const cleared = await page.evaluate(async () => { await waitForLocalSaves(); return getExperiment("one"); });
    assert.equal(cleared.project, "", "explicitly clearing a project must survive older-client checks");
    assert.equal(Object.hasOwn(cleared, "relatedRecordIds"), false, "unmodified legacy fields stay absent");
    await el("[data-record-project]").fill("Cedar");
    async function link(id) {
      await el("[data-link-picker] summary").click();
      await el(`[data-link-id="${id}"]`).click();
    }
    await link("ref");
    await el("[data-related-links] [data-unlink]").click();
    assert.deepEqual(await page.evaluate(async () => { await waitForLocalSaves(); return (await getExperiment("one")).relatedRecordIds; }), [], "explicitly clearing links must persist");
    await link("ref");
    await link("card");
    assert.deepEqual(await page.evaluate(async () => { await waitForLocalSaves(); return (await getExperiment("one")).relatedRecordIds; }), ["ref", "card"]);
    await el("[data-related-links] a[href='#/antibody/ref']").click();
    await el("[data-action=edit-antibody]").click();
    await link("card");
    await el("[data-antibody-form] [type=submit]").click();
    await el("[data-antibody-form]").waitFor({state:"detached"});
    await el("[data-related-links] a[href='#/surgery/card']").click();
    await link("one");
    await el("[data-surgery-details-form] [type=submit]").click();
    await page.waitForFunction(async () => (await getExperiment("card")).relatedRecordIds?.includes("one"));
    assert.equal(await page.evaluate(() => surgeryCsv([activeSurgery], "active").includes('"project","related_record_ids"')), true);
    await el(".primary-navigation a[href='#/surgeries']").click();
    await el("[data-surgery-search]").waitFor();
    assert.equal(await el(".surgery-row").count(), 1);
    assert.equal(await el("[data-project-filter]").inputValue(), "Cedar");
    await el(".primary-navigation a[href='#/']").click();
    await el("[data-navigation-report]").click();
    assert.deepEqual(await el(".metric-value").allTextContents(), ["2", "1", "0", "1"]);
    await capture("dashboard");
    await page.setViewportSize({ width: 360, height: 800 });
    await capture("report-mobile");
    await el("[data-return]").click();
    await el("[data-section-picker]").selectOption("section:b");
    await el("[data-project-filter]").selectOption("");
    await capture("mobile");
    assert.equal(await el(".experiment-row").count(), 1);
    await el("[data-action=manage-fields]").first().click();
    await capture("fields-mobile");
    await page.keyboard.press("Escape");
    console.log("PASS cross-area project search, links, project report, desktop and mobile views, section recovery");
    const other = await context.newPage();
    await other.goto(origin);
    await other.locator("[data-section-nav]").waitFor();
    assert.equal(await other.locator("[data-action=add-section]").isEnabled(), false);
    await other.locator("[data-filter=search]").fill("TAM");
    assert.equal(await other.locator(".experiment-row").count(), 1);
    await other.locator("[data-navigation-section='section:a']").click();
    assert.equal(await other.locator("[data-action=manage-fields]").first().isEnabled(), false);
    await other.locator("[data-navigation-report]").click();
    await other.locator("[data-project-filter]").selectOption("Maple");
    assert.deepEqual(await other.locator(".metric-value").allTextContents(), ["1", "1", "0", "0"]);
    assert.deepEqual(errors, []);
    console.log("PASS read-only search and project dashboard with editing disabled");
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
