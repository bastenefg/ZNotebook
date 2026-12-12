"use strict";
// Synthetic browser-only notebook. All network requests are intercepted.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const origin = "http://127.0.0.1:45898";
const assets = new Set(["index.html", "antibodies.js", "surgeries.js", "editor.js", "sections.js", "app.js", "styles.css", "navigation.js", "navigation.css", "record-index.js",
  "workspace-sync.js", "backup.js", "media.js", "persistence.js", "swiss-details.css"]);

// Hidden management actions must be reachable through their visible summaries.
async function reveal(control) {
  await control.waitFor({ state: "attached" });
  const closed = control.locator("xpath=ancestor::details[not(@open)]");
  const depth = await closed.count();
  for (let i = 0; i < depth; i++) await closed.first().locator(":scope > summary").click();
  await control.waitFor({ state: "visible" });
  return control;
}

async function checkNotebookBadges(page, fits) {
  const fixture = await page.evaluate(async () => {
    // Extra fields keep the status, outcome and tag columns under realistic width pressure.
    const section = { id: "labels", name: "Label checks", columns: [
      ...defaultColumns(),
      ...["Batch", "Sample", "Slide"].map(id => ({ id, label: id + " ID", kind: "custom", type: "text" })),
    ] };
    const status = "Ready for the next round of team review and sign off";
    const outcome = "AwaitingExternalVerificationAndFinalConfirmation";
    const tag = "Notes for a later check by the full review team";
    const identifier = "Reference" + "0123456789".repeat(5);
    taxonomy.sections = [section];
    taxonomy.statuses = [{ value: "review", label: status }];
    taxonomy.outcomes = [{ value: "verification", label: outcome }];
    saveTaxonomy();
    const records = Array.from({ length: Math.max(DEFAULT_STATUSES.length, DEFAULT_OUTCOMES.length) }, (_, i) => ({
      status: DEFAULT_STATUSES[i % DEFAULT_STATUSES.length].value,
      outcome: DEFAULT_OUTCOMES[i % DEFAULT_OUTCOMES.length].value,
      labels: ["Pending", "Completed"],
    }));
    records.push({ status: "review", outcome: "verification", labels: [tag, identifier] });
    await replaceAllExperiments(records.map((fields, i) => createExperiment(section, {
      ...fields, title: "Review entry " + i, customFields: { Batch: "B-004", Sample: "M-018", Slide: "H-210" },
    })));
    await loadExperiments();
    await route();
    return { defaults: [...DEFAULT_STATUSES, ...DEFAULT_OUTCOMES].map(option => option.label),
      columns: section.columns.map(column => column.label), status, outcome, tag, identifier };
  });
  const errors = [];
  for (const width of [1320, 1024, 970, 768, 761, 390, 320]) {
    await page.setViewportSize({ width, height: 830 });
    if (width <= 760) {
      for (const button of await page.locator("[data-row-fields]").all()) {
        if (await button.getAttribute("aria-expanded") === "false") await button.click();
      }
    }
    await fits(`Notebook badges at ${width}px`);
    const issues = await page.evaluate(({ defaults, columns, status, outcome, tag, identifier }) => {
      const problems = [];
      const checkVisible = (selector, names) => {
        const nodes = [...document.querySelectorAll(".experiments-table " + selector)].filter(node => node.getClientRects().length);
        const labels = new Set(nodes.map(node => node.textContent.trim()));
        for (const name of new Set(names)) if (!labels.has(name)) problems.push(`Missing ${selector}: ${name}`);
        return nodes;
      };
      const headings = checkVisible(".zn-column", innerWidth <= 760 ? ["Status"] : columns);
      const pills = checkVisible(".pill", [...defaults, "Pending", "Completed", status, outcome]);
      const tags = checkVisible(".label-pill", ["Pending", "Completed", tag, identifier]);
      // DOM text alone cannot distinguish "Pending" from "Pendin" and "g" on two lines.
      const range = document.createRange();
      const fragments = [];
      const outside = (rect, box) => rect.left < box.left - 1 || rect.right > box.right + 1 ||
        rect.top < box.top - 1 || rect.bottom > box.bottom + 1;
      for (const badge of [...headings, ...pills, ...tags]) {
        const label = badge.textContent.trim();
        const cell = badge.closest("th, td").getBoundingClientRect();
        const box = badge.getBoundingClientRect();
        if (outside(box, cell)) problems.push(`Badge outside cell: ${label}`);
        const lines = new Set();
        const walker = document.createTreeWalker(badge, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const match of node.data.matchAll(/\S+/g)) {
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const rects = [...range.getClientRects()].filter(rect => rect.width > 0);
            if (!rects.length || rects.some(rect => outside(rect, box) || outside(rect, cell))) {
              problems.push(`Text clipped or overlapping the next cell: ${label}`);
            }
            const tops = new Set();
            for (const rect of rects) {
              if (fragments.some(({ owner, bounds }) => owner !== badge &&
                rect.left < bounds.right - 1 && rect.right > bounds.left + 1 &&
                rect.top < bounds.bottom - 1 && rect.bottom > bounds.top + 1)) {
                problems.push(`Overlapping badge text: ${label}`);
              }
              fragments.push({ owner: badge, bounds: rect });
              tops.add(Math.round(rect.top));
            }
            // Tokens wider than the cell must be allowed to wrap.
            if (tops.size > 1 && ![identifier, outcome].includes(match[0])) problems.push(`Split word "${match[0]}" in ${badge.className}`);
            for (const top of tops) lines.add(top);
          }
        }
        if (innerWidth <= 390 && [status, outcome, tag, identifier].includes(label) && lines.size < 2) {
          problems.push(`Long mobile badge did not wrap: ${label}`);
        }
      }
      return [...new Set(problems)];
    }, fixture);
    errors.push(...issues.map(issue => `${width}px ${issue}`));
  }
  assert.deepEqual(errors, [], "Badge words stay intact and fit in their cells");
  console.log("PASS status, outcome and tag text ranges on desktop, tablet and expanded mobile rows");
}

async function run() {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1320, height: 830 }, colorScheme: "light", serviceWorkers: "block" });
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
    const screenshots = process.env.NAVIGATION_SCREENSHOTS || fs.mkdtempSync(path.join(os.tmpdir(), "notebook-navigation-"));
    fs.mkdirSync(screenshots, { recursive: true });
    const fits = async name => {
      const sizes = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll("dialog[open]")]
        .map(node => ({ available: node.clientWidth, actual: node.scrollWidth })));
      for (const { available, actual } of sizes) {
        assert.ok(actual <= available + 1, `${name} uses ${actual}px, exceeding available ${available}px`);
      }
      // A fixed desktop cell width can overlap its neighbour while the whole page still fits.
      const collisions = await el(".experiment-row").evaluateAll(rows => rows.flatMap(row => {
        const cells = [...row.querySelectorAll(".zn-id, .zn-record, .zn-key, .zn-reveal")];
        return cells.slice(1).flatMap((cell, i) => {
          const previous = cells[i];
          const left = previous.getBoundingClientRect();
          const right = cell.getBoundingClientRect();
          if (!left.width || !right.width || left.bottom <= right.top || left.top >= right.bottom) return [];
          const start = Math.min(right.left, cell.querySelector(".pill")?.getBoundingClientRect().left ?? right.left);
          return left.right > start + 1 ? [`${previous.className} overlaps ${cell.className}`] : [];
        });
      }));
      assert.deepEqual(collisions, [], `${name} keeps IDs, titles, status, and expand controls separate`);
    };
    const capture = async name => {
      await fits(name);
      await page.screenshot({ path: path.join(screenshots, name + ".png"), animations: "disabled" });
    };
    const darkCapture = async name => {
      const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.emulateMedia({ colorScheme: "dark" });
      await page.waitForFunction(previous => getComputedStyle(document.body).backgroundColor !== previous, light);
      await capture(name);
      await page.emulateMedia({ colorScheme: "light" });
      await page.waitForFunction(previous => getComputedStyle(document.body).backgroundColor === previous, light);
    };
    const action = name => el(`[data-action="${name}"]:not([data-column-id])`).first();
    const clickAction = async name => (await reveal(action(name))).click();
    const toggleDeleted = async (name, checked) => {
      const control = await reveal(el(`[data-filter="${name}"]`));
      await control.setChecked(checked);
      const summary = control.locator("xpath=ancestor::details[@open][1]/summary");
      if (await summary.isVisible()) await summary.click();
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
        { id: "one", title: "Cedar follow-up notes", sectionId: "a", project: "Cedar", customFields: { "field-note": "TAM" },
          summary: "Review planned for next week." },
        { id: "NB-2026-M018-0042", title: "Slide inventory · M-018", sectionId: "b", project: "Maple",
          summary: "Image labels checked against the inventory.", status: "in-progress", labels: ["Review"] },
        { id: "three", title: "Needs section", sectionId: "missing", project: "Cedar", customFields: { legacy: "old value" } },
        { id: "four", title: "Archived entry", sectionId: "old" },
        { id: "five", title: "Deleted entry", sectionId: "a", deletedAt: now() },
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
    const nav = el("[data-section-nav]");
    const first = await nav.locator("[data-navigation-section='section:a']").boundingBox();
    const second = await nav.locator("[data-navigation-section='section:b']").boundingBox();
    assert.ok(first && second && second.x > first.x && Math.abs(first.y - second.y) < 2,
      "The desktop section index runs horizontally");
    const ids = el(".experiment-row .zn-id");
    assert.equal(await ids.count(), 2, "Each Swiss Index row shows a record ID");
    assert.deepEqual(await ids.allTextContents(), ["one", "NB-2026-M018-0042"], "IDs match the original record keys");
    for (const control of [action("backup"), el("[data-navigation-report]"), el("[data-filter=search]")]) {
      assert.ok(await control.isVisible(), "Common desktop controls stay visible outside the management menus");
    }
    await capture("desktop");
    await darkCapture("desktop-dark");
    await el("[data-filter=search]").fill("NB-2026-M018-0042");
    assert.deepEqual(await ids.allTextContents(), ["NB-2026-M018-0042"], "Full IDs are searchable");
    await el("[data-filter=search]").fill("M018-0042");
    assert.deepEqual(await ids.allTextContents(), ["NB-2026-M018-0042"], "An ID suffix finds the intended record");
    await el("[data-filter=search]").clear();
    await toggleDeleted("show-deleted", true);
    assert.equal(await el(".row-link[href='#/record/five']").count(), 1);
    await toggleDeleted("show-deleted", false);
    await toggleDeleted("show-deleted-sections", true);
    assert.equal(await el(".row-link[href='#/record/four']").count(), 1);
    await toggleDeleted("show-deleted-sections", false);
    for (const [name, form] of [["add-section", "section"], ["edit-labels", "label"]]) {
      await clickAction(name);
      await el(`[data-${form}-form] [data-dialog-close]`).click();
    }
    await el("[data-navigation-section='section:b']").click();
    assert.equal(await el(".experiment-row").count(), 1);
    assert.equal(await nav.locator("[aria-pressed=true]").getAttribute("data-navigation-section"), "section:b");
    await el("[data-section-nav] [data-navigation-section='']").click();
    assert.equal(await el(".experiment-row").count(), 2, "All sections restores both active tables");
    assert.equal(await nav.locator("[aria-pressed=true]").getAttribute("data-navigation-section"), "");
    await el("[data-navigation-section='section:a']").click();
    for (const [name, form] of [["add-column", "column"], ["rename-section", "rename-section"]]) {
      await clickAction(name);
      await el(`[data-${form}-form] [data-dialog-close]`).click();
    }
    const [prompt] = await Promise.all([
      page.waitForEvent("dialog").then(async dialog => { await dialog.dismiss(); return dialog.message(); }),
      clickAction("delete-section"),
    ]);
    assert.match(prompt, /In-vivo Experiments/);
    assert.equal(await el(".row-link[href='#/record/one']").count(), 1, "Cancel leaves the section intact");
    await clickAction("manage-fields");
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
    await clickAction("manage-fields");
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
    const expander = el("[data-row-fields]");
    assert.equal(await expander.getAttribute("aria-expanded"), "false");
    await expander.click();
    assert.equal(await expander.getAttribute("aria-expanded"), "true");
    assert.equal(await el(".zn-project-cell").innerText(), "Maple");
    assert.ok(await el(".zn-project-cell").isVisible(), "Expanding a mobile record exposes the project");
    await capture("mobile-expanded");
    await expander.click();
    assert.equal(await expander.getAttribute("aria-expanded"), "false");
    assert.equal(await el(".zn-project-cell").isVisible(), false);
    await clickAction("manage-fields");
    await capture("fields-mobile");
    await page.keyboard.press("Escape");
    await el("[data-section-picker]").selectOption("");
    assert.equal(await el(".experiment-row").count(), 3, "All sections includes the recovered record on mobile");
    await capture("mobile-all");
    await darkCapture("mobile-dark");
    for (const width of [320, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      await fits(`All sections at ${width}px`);
    }
    console.log("PASS Swiss Index desktop navigation, mobile picker, section menus and light/dark layout");
    console.log("PASS cross-area project search, links, project report, desktop and mobile views, section recovery");
    const other = await context.newPage();
    await other.goto(origin);
    await other.locator("[data-section-nav]").waitFor();
    assert.equal(await other.locator("[data-action=add-section]").isEnabled(), false);
    await other.locator("[data-filter=search]").fill("TAM");
    assert.equal(await other.locator(".experiment-row").count(), 1);
    await other.locator("[data-navigation-section='section:a']").click();
    assert.equal(await other.locator("[data-action=manage-fields]").first().isEnabled(), false);
    await other.setViewportSize({ width: 360, height: 800 });
    await other.locator("[data-row-fields]").click();
    assert.ok(await other.locator(".zn-project-cell").isVisible(), "Read-only mobile users can expand a record");
    await other.locator("[data-navigation-report]").click();
    await other.locator("[data-project-filter]").selectOption("Maple");
    assert.deepEqual(await other.locator(".metric-value").allTextContents(), ["1", "1", "0", "0"]);
    await checkNotebookBadges(page, fits);
    assert.deepEqual(errors, []);
    console.log("Navigation screenshots saved to", screenshots);
    console.log("PASS read-only search and project dashboard with editing disabled");
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
