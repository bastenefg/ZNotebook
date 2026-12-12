"use strict";

const NotebookNavigation = (() => {
  // Filter state belongs to the current tab. Edits use the existing record and taxonomy save paths.
  let selected = "";
  let project = "";
  let reportOpen = false;
  const pageSize = 50;
  const limit = new Map();
  const clean = value => String(value ?? "").trim();
  const key = value => clean(value).toLowerCase();
  const assigned = record => clean(record.project);
  const related = record => Array.isArray(record?.relatedRecordIds) ? record.relatedRecordIds : [];
  const area = record => isSurgeryRecord(record) ? "Surgeries" : isAntibodyRecord(record) ? "IHC/IF" : "Notebook";
  const href = record => `#/${isSurgeryRecord(record) ? "surgery" : isAntibodyRecord(record) ? "antibody" : "record"}/${escapeHtml(record.id)}`;

  function projectNames() {
    const values = new Map();
    for (const record of experiments) {
      const name = assigned(record);
      if (name && !isDeletedRecord(record)) values.set(key(name), name);
    }
    if (project) values.set(key(project), project);
    return [...values.values()].sort((a, b) => a.localeCompare(b));
  }

  function matchesProject(record) {
    return !project || key(record.project) === key(project);
  }

  function projectBadge(record) {
    return assigned(record) ? `<span class="zn-project">${escapeHtml(assigned(record))}</span>` : "";
  }

  function projectFilter() {
    const options = projectNames().map(name => ({ value: name, label: name }));
    return `<select class="select zn-project-filter" aria-label="Filter by project" data-navigation-filter data-project-filter>
      ${optionList([{ value: "", label: "All projects" }, ...options], project)}
    </select>`;
  }

  function bindProject(refresh) {
    app.querySelector("[data-project-filter]").addEventListener("change", event => {
      project = event.target.value;
      limit.clear();
      refresh();
      app.querySelector("[data-project-filter]")?.focus({ preventScroll: true });
    });
  }

  function recordName(record) {
    return `${area(record)} · ${record.title}${isDeletedRecord(record) ? " (deleted)" : ""}`;
  }

  function linkMarkup(id, record, removable = false) {
    const label = record ? recordName(record) : `Unavailable · ${id}`;
    const title = escapeHtml(label);
    return `<span class="zn-reference" data-related-id="${escapeHtml(id)}">
      ${record ? `<a href="${href(record)}">${title}</a>` : `<span>${title}</span>`}
      ${removable ? `<button type="button" class="icon-btn compact" data-unlink aria-label="Unlink ${title}">${ICONS.close}</button>` : ""}
    </span>`;
  }

  function fields(record, { locked = false } = {}) {
    locked = locked || !canEditNotebook();
    const projectValue = record ? assigned(record) : project;
    const byId = new Map(experiments.map(item => [item.id, item]));
    const ids = new Set(related(record));
    const outgoing = [...ids].map(id => linkMarkup(id, byId.get(id), !locked)).join("");
    const incoming = record ? experiments.filter(item => !isDeletedRecord(item) && item.id !== record.id &&
      !ids.has(item.id) && related(item).includes(record.id)).map(item => linkMarkup(item.id, item)).join("") : "";
    const listId = `projects-${uid()}`;
    return `<div class="zn-fields" data-project-fields>
      ${locked ? `<div class="field-group"><span class="field-label">Project</span><span>${escapeHtml(projectValue || "No project")}</span></div>`
        : `<label class="field-group"><span class="field-label">Project</span>
          <input class="field" list="${listId}" value="${escapeHtml(projectValue)}" placeholder="Choose or enter a project" data-record-project autocomplete="off" />
          <datalist id="${listId}">${projectNames().map(name => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist>
        </label>`}
      <div class="field-group"><span class="field-label">Related records</span>
        <div class="zn-links" data-related-links>${outgoing}</div>
        ${locked ? (outgoing ? "" : '<span class="zn-help">None linked</span>') : `<details data-link-picker>
          <summary>Link a record</summary>
          <input class="field" type="search" aria-label="Find a related record" placeholder="Search all work areas" data-link-search />
          <div class="zn-choices" data-link-choices></div>
          <span class="zn-help" role="status" data-link-count></span>
        </details>`}
      </div>
      ${incoming ? `<div class="field-group"><span class="field-label">Linked from</span><div class="zn-links">${incoming}</div></div>` : ""}
    </div>`;
  }

  function applyFields(root, record) {
    const editor = root.querySelector("[data-project-fields]");
    const input = editor?.querySelector("[data-record-project]");
    if (!input) return;
    const value = clean(input.value);
    const ids = [...new Set([...editor.querySelectorAll("[data-related-links] [data-related-id]")]
      .map(item => item.dataset.relatedId).filter(id => id && id !== record.id))];
    // Explicit clears distinguish a deliberate edit from an older client omitting
    // fields it doesn't know. Leave never-set properties absent on legacy records.
    if (value || Object.hasOwn(record, "project")) record.project = value;
    if (ids.length || Object.hasOwn(record, "relatedRecordIds")) record.relatedRecordIds = ids;
  }

  function bindFields(root, record, onChange) {
    const editor = root.querySelector("[data-project-fields]");
    const picker = editor?.querySelector("[data-link-picker]");
    if (!picker) return;
    const outgoing = editor.querySelector("[data-related-links]");
    const search = picker.querySelector("[data-link-search]");
    const choices = picker.querySelector("[data-link-choices]");
    const changed = () => {
      if (record && record === activeExperiment) applyFields(root, record);
      onChange?.();
    };
    const refresh = () => {
      if (!picker.open) return;
      const needle = key(search.value);
      const ids = new Set([...outgoing.children].map(node => node.dataset.relatedId));
      const matches = experiments.filter(item => item.id !== record?.id && !isDeletedRecord(item) &&
        !ids.has(item.id) && (!needle || key([recordName(item), item.id, item.project, item.catalogNumber].join(" ")).includes(needle)));
      choices.innerHTML = matches.slice(0, 30).map(item =>
        `<button class="btn ghost" type="button" data-link-id="${escapeHtml(item.id)}">
          ${escapeHtml(recordName(item))}<small>${escapeHtml([assigned(item), item.catalogNumber || item.startDate || item.id].filter(Boolean).join(" · "))}</small>
        </button>`).join("");
      picker.querySelector("[data-link-count]").textContent = matches.length > 30
        ? `Showing 30 of ${matches.length}. Refine your search to see other matches.` : matches.length ? "" : "No matching records";
    };
    editor.querySelector("[data-record-project]").addEventListener("input", changed);
    picker.addEventListener("toggle", refresh);
    search.addEventListener("input", refresh);
    search.addEventListener("keydown", event => { if (event.key === "Enter") event.preventDefault(); });
    choices.addEventListener("click", event => {
      const button = event.target.closest("[data-link-id]");
      if (!button || !canEditNotebook()) return;
      const item = experiments.find(row => row.id === button.dataset.linkId);
      if (!item || item.id === record?.id || isDeletedRecord(item)) return;
      outgoing.insertAdjacentHTML("beforeend", linkMarkup(item.id, item, true));
      picker.open = false;
      search.value = "";
      picker.querySelector("summary").focus();
      changed();
    });
    outgoing.addEventListener("click", event => {
      const button = event.target.closest("[data-unlink]");
      if (!button || !canEditNotebook()) return;
      button.closest("[data-related-id]").remove();
      picker.querySelector("summary").focus();
      refresh();
      changed();
    });
    // A route change behind an unsaved modal would leave the form open over the new record.
    if (editor.closest(".dialog")) {
      for (const anchor of editor.querySelectorAll("a")) anchor.replaceWith(anchor.textContent);
      choices.addEventListener("click", () => {
        for (const anchor of outgoing.querySelectorAll("a")) anchor.replaceWith(anchor.textContent);
      });
    }
  }

  function reportFields(record) {
    const result = [];
    if (assigned(record)) result.push({ label: "Project", value: assigned(record) });
    if (related(record).length) {
      const byId = new Map(experiments.map(item => [item.id, item]));
      result.push({ label: "Related records", value: related(record).map(id =>
        byId.has(id) ? `${recordName(byId.get(id))} (${id})` : id).join(", ") });
    }
    return result;
  }

  function select(id) {
    selected = id ? `section:${id}` : "";
    reportOpen = false;
    limit.clear();
  }

  function detailSection(record) {
    return sections().find(section => section.id === record.sectionId) ||
      { id: record.sectionId, name: "Unassigned", unassigned: true, columns: [] };
  }

  function unassignedNotice(section, record) {
    if (!section.unassigned) return "";
    const destinations = sections().filter(item => !isDeletedSection(item));
    const values = Object.entries(record.customFields || {}).filter(([, value]) => clean(value));
    return `<section class="panel zn-unassigned">
      <div><strong>Original section unavailable</strong>
        <p>Section ID <code>${escapeHtml(record.sectionId || "Unknown")}</code>. Choosing a section preserves the stored fields.</p>
        ${values.length ? `<details><summary>Stored fields</summary><dl>${values.map(([field, value]) =>
          `<dt>${escapeHtml(field)}</dt><dd>${escapeHtml(String(value))}</dd>`).join("")}</dl></details>` : ""}
      </div>
      ${destinations.length && !isDeletedRecord(record) ? `<form data-reassign>
        <select class="select" aria-label="Destination section" required>
          <option value="">Choose a section</option>
          ${optionList(destinations.map(item => ({ value: item.id, label: item.name })), "")}
        </select>
        <button type="submit" class="btn primary">Assign section</button>
      </form>` : ""}
    </section>`;
  }

  function bindReassignment(record) {
    const form = app.querySelector("[data-reassign]");
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const sectionId = form.querySelector("select").value;
      if (!canEditNotebook() || activeExperiment !== record ||
        !sections().some(item => item.id === sectionId && !isDeletedSection(item))) return;
      const page = form.closest("main");
      page.inert = true;
      try {
        record.sectionId = sectionId;
        record.updatedAt = now();
        await stageRecordSave(record);
        select(sectionId);
        if (activeExperiment === record) await route();
        flushRecordDraft(record.id).catch(reportLocalSaveError);
      } catch (error) {
        reportLocalSaveError(error);
      } finally { page.inert = false; }
    });
  }

  function groups() {
    const known = new Set(sections().map(section => section.id));
    const missing = new Set();
    for (const record of experiments) {
      if (!isSurgeryRecord(record) && !isAntibodyRecord(record) && !known.has(record.sectionId) &&
          (currentFilters.showDeleted || !isDeletedRecord(record))) missing.add(record.sectionId);
    }
    const groups = visibleSections().map(section => ({
      section, id: `section:${section.id}`, label: section.name + (isDeletedSection(section) ? " (deleted)" : ""),
      rows: sectionRecords(section).filter(matchesProject),
    }));
    if (missing.size) groups.push({
      id: "unassigned", label: "Unassigned", section: null,
      rows: [...missing].flatMap(id => sectionRecords({ id })).filter(matchesProject),
    });
    return groups;
  }

  function groupMarkup(group) {
    const { section, rows, id } = group;
    const visible = rows.slice(0, limit.get(id) || pageSize);
    const more = rows.length > visible.length ? `<button type="button" class="btn zn-more" data-navigation-section data-more="${escapeHtml(id)}">
      Show more · ${rows.length - visible.length} remaining</button>` : "";
    if (section) {
      const markup = renderSectionTable(section, visible, rows.length);
      return `<div class="zn-group">${markup}${more}</div>`;
    }
    return `<section class="section-block">
      <div><h2>Unassigned</h2><p class="zn-help">These records refer to missing sections. Open a record to choose a destination.</p></div>
      <div class="panel zn-missing">
        ${visible.map(record => `<a href="${href(record)}">${escapeHtml(record.title)}${isDeletedRecord(record) ? " (deleted)" : ""}
        <small>Section ID ${escapeHtml(record.sectionId || "unknown")}</small></a>`).join("") || `<p>No matching records</p>`}
      </div>${more}
    </section>`;
  }

  function refreshResults() {
    const all = groups();
    if (!all.some(group => group.id === selected)) selected = "";
    const total = all.reduce((sum, group) => sum + group.rows.length, 0);
    const options = [{ id: "", label: "All sections", count: total },
      ...all.map(group => ({ id: group.id, label: group.label, count: group.rows.length }))];
    const current = options.find(item => item.id === selected);
    const filtering = Boolean(currentFilters.search.trim() || project);
    const results = all.filter(group => (!selected || group.id === selected) && (!filtering || group.rows.length));
    app.querySelector("[data-section-nav]").innerHTML = options.map(option =>
      `<button type="button" data-navigation-section="${escapeHtml(option.id)}" aria-pressed="${option.id === selected}">
        ${escapeHtml(option.label)} <span>${option.count}</span>
      </button>`).join("");
    app.querySelector("[data-section-picker]").innerHTML = optionList(
      options.map(item => ({ value: item.id, label: `${item.label} (${item.count})` })), selected);
    app.querySelector("[data-results-count]").textContent = `${current.label} · ${current.count} ${current.count === 1 ? "record" : "records"}`;
    app.querySelector(".zn-options").classList.toggle("includes-deleted", currentFilters.showDeleted || currentFilters.showDeletedSections);
    app.querySelector("[data-notebook-results]").innerHTML = results.map(groupMarkup).join("") ||
      `<div class="panel empty"><strong>${filtering ? "No matching records" : "No active sections"}</strong>
        ${filtering ? '<button type="button" class="btn" data-navigation-section data-clear-filters>Clear filters</button>' : ""}
      </div>`;
    updateEditorLeaseUi();
  }

  function renderNotebook() {
    if (reportOpen) return renderReport();
    renderShell(`<main class="page zn-notebook">
      <h1 class="zn-sr">${escapeHtml(term("notebook"))}</h1>
      <section class="zn-toolbar" aria-label="Notebook search and filters">
        <div class="search-control">${ICONS.search}
          <input class="field" type="search" aria-label="Search notebook" placeholder="Search" value="${escapeHtml(currentFilters.search)}" data-filter="search" data-navigation-filter />
        </div>
        <select class="select zn-picker" aria-label="Choose a section" data-section-picker data-navigation-filter></select>
        ${projectFilter()}
        <button class="btn ghost" type="button" data-navigation-report>Dashboard</button>
        <details class="zn-menu zn-options" name="notebook-tools">
          <summary class="btn ghost" aria-label="Notebook options" title="Notebook options">${ICONS.settings}</summary>
          <div class="zn-menu-items">
            <button class="btn ghost" type="button" data-action="add-section">${ICONS.add} Add section</button>
            <button class="btn ghost" type="button" data-action="edit-labels">${ICONS.pencil} Edit labels</button>
            <label class="filter-toggle"><input type="checkbox" data-navigation-filter data-filter="show-deleted" ${currentFilters.showDeleted ? "checked" : ""} />Show deleted records</label>
            ${sections().some(isDeletedSection) ? `<label class="filter-toggle"><input type="checkbox" data-navigation-filter data-filter="show-deleted-sections" ${currentFilters.showDeletedSections ? "checked" : ""} />Show deleted sections</label>` : ""}
          </div>
        </details>
      </section>
      <nav class="zn-sections" data-section-nav aria-label="Sections"></nav>
      <p class="zn-sr" role="status" data-results-count></p>
      <div class="sections-stack" data-notebook-results></div>
    </main>`);
    const main = app.querySelector(".zn-notebook");
    bindProject(refreshResults);
    main.querySelector("[data-filter='search']").addEventListener("input", event => {
      currentFilters.search = event.target.value;
      limit.clear();
      refreshResults();
    });
    main.querySelector("[data-section-picker]").addEventListener("change", event => {
      selected = event.target.value;
      refreshResults();
    });
    for (const [name, property] of [["show-deleted", "showDeleted"], ["show-deleted-sections", "showDeletedSections"]]) {
      main.querySelector(`[data-filter="${name}"]`)?.addEventListener("change", event => {
        currentFilters[property] = event.target.checked;
        refreshResults();
      });
    }
    main.addEventListener("keydown", event => {
      const menu = event.target.closest(".zn-menu[open]");
      if (event.key === "Escape" && menu) {
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    });
    main.addEventListener("focusout", event => {
      const menu = event.target.closest(".zn-menu[open]");
      if (menu && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    main.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) {
        const row = event.target.closest("[data-record-href]");
        if (row && !event.target.closest("a, input, select, textarea") && !window.getSelection()?.toString()) location.hash = row.dataset.recordHref;
        return;
      }
      const data = button.dataset;
      const menu = button.closest(".zn-menu");
      if (menu) {
        menu.open = false;
        menu.querySelector("summary").focus({ preventScroll: true });
      }
      if (data.rowFields !== undefined) {
        const expanded = button.closest("tr").classList.toggle("zn-expanded");
        button.setAttribute("aria-expanded", String(expanded));
      } else if (data.navigationReport !== undefined) {
        reportOpen = true;
        renderReport();
      } else if (data.clearFilters !== undefined) {
        currentFilters.search = project = "";
        limit.clear();
        renderNotebook();
      } else if (data.more !== undefined) {
        limit.set(data.more, (limit.get(data.more) || pageSize) + pageSize);
        refreshResults();
        [...main.querySelectorAll("[data-more]")].find(node => node.dataset.more === data.more)?.focus({ preventScroll: true });
      } else if (data.navigationSection !== undefined) {
        selected = data.navigationSection;
        refreshResults();
        main.querySelector("[data-section-nav] [aria-pressed=true]")?.focus({ preventScroll: true });
      } else if (canEditNotebook()) {
        switch (data.action) {
          case "edit-labels": openLabelDialog(); break;
          case "add-section": openSectionDialog(); break;
          case "new-record": openNewRecordDialog(data.sectionId); break;
          case "add-column": openColumnDialog(data.sectionId); break;
          case "rename-section": openRenameSectionDialog(data.sectionId); break;
          case "delete-section": deleteSection(data.sectionId); break;
          case "restore-section": restoreSection(data.sectionId); break;
          case "manage-fields": manageFields(data.sectionId, data.columnId); break;
        }
      }
    });
    refreshResults();
  }

  function validate(input, message) {
    if (!message) return true;
    input.setCustomValidity(message);
    input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
    input.reportValidity();
    return false;
  }

  function validateName(name, input) {
    const duplicate = sections().some(section => !isDeletedSection(section) && key(section.name) === key(name));
    return validate(input, duplicate ? "An active section already uses this name." : "");
  }

  function validateColumns(columns, input) {
    const seen = new Set();
    for (const column of columns) {
      const name = key(column.label);
      if (!name) return validate(input, "Enter a field name.");
      if (seen.has(name)) return validate(input, "Use a different field name, or show the existing field in Fields.");
      seen.add(name);
    }
    return true;
  }

  function suggestions(section, columns) {
    const values = ["Sample ID", "Batch ID"];
    const name = key(section.name);
    if (/in[\s-]?vivo/.test(name)) values.unshift("status", "outcome");
    if (/histolog/.test(name)) values.push("Slide ID");
    if (/islet|isolat/.test(name)) values.reverse();
    const normalize = label => key(label).replace(/[\s_-]/g, "");
    const present = new Set(columns.map(item => normalize(item.label)));
    return values.map(value => BUILTIN_COLUMNS[value]
      ? { ...BUILTIN_COLUMNS[value], label: term(value) }
      : { kind: "custom", type: "text", label: value })
      .filter(item => !present.has(normalize(item.label)) && (!item.id || !columns.some(column => column.id === item.id)));
  }

  function manageFields(sectionId, columnId) {
    const section = sections().find(item => item.id === sectionId);
    if (!section || isDeletedSection(section) || !canEditNotebook()) return;
    const original = JSON.stringify(section.columns);
    const columns = section.columns.map(column => ({ ...column }));
    const dialog = document.createElement("dialog");
    dialog.className = "panel zn-dialog";
    dialog.setAttribute("aria-labelledby", "zn-fields-title");
    dialog.innerHTML = `<form data-manage-fields>
      <div class="dialog-heading"><div><p class="eyebrow">${escapeHtml(section.name)}</p><h2 id="zn-fields-title">Manage fields</h2></div>
        <button class="icon-btn" type="button" data-cancel aria-label="Close">${ICONS.close}</button></div>
      <p class="zn-help">Hidden fields stay in record details and exports. Rename or reorder fields without changing their values.</p>
      <div data-field-list></div>
      <div class="zn-suggestions" data-suggestions></div>
      <p class="zn-help" role="status" data-fields-message></p>
      <div class="dialog-actions"><button class="btn ghost" type="button" data-cancel>Cancel</button>
        <button class="btn primary" type="submit">Save fields</button></div>
    </form>`;
    const form = dialog.querySelector("form");
    const list = form.querySelector("[data-field-list]");
    const recommended = form.querySelector("[data-suggestions]");
    const status = form.querySelector("[data-fields-message]");
    let offered = [];
    const render = () => {
      list.innerHTML = columns.map((column, index) => `<div class="zn-field-row" data-column-index="${index}">
        <label><span class="zn-help">${escapeHtml(column.kind === "builtin" ? term(column.field) : humanizeOption(column.type))}</span>
          <input class="field" data-field-name value="${escapeHtml(column.label)}" required /></label>
        <label class="filter-toggle"><input type="checkbox" data-field-show ${column.hidden ? "" : "checked"} />Show</label>
        <button type="button" class="icon-btn" data-move="-1" aria-label="Move ${escapeHtml(column.label)} up" ${index ? "" : "disabled"}>${ICONS.arrowUp}</button>
        <button type="button" class="icon-btn" data-move="1" aria-label="Move ${escapeHtml(column.label)} down" ${index < columns.length - 1 ? "" : "disabled"}>${ICONS.arrowDown}</button>
      </div>`).join("") || '<p>No optional fields. Add a suggestion below or use Add column from the section.</p>';
      offered = suggestions(section, columns);
      recommended.innerHTML = offered.length ? `<span class="field-label">Suggestions</span>${offered.map((column, index) =>
        `<button class="btn" type="button" data-suggestion="${index}">${ICONS.add} ${escapeHtml(column.label)}</button>`).join("")}` : "";
    };
    form.addEventListener("input", event => {
      const field = event.target;
      const row = field.closest("[data-column-index]");
      if (!row) return;
      const column = columns[Number(row.dataset.columnIndex)];
      if (field.matches("[data-field-name]")) column.label = field.value;
      if (field.matches("[data-field-show]")) {
        if (field.checked) delete column.hidden;
        else column.hidden = true;
      }
      status.textContent = "";
    });
    form.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-cancel")) return dialog.close();
      if (button.dataset.suggestion !== undefined) {
        const suggested = offered[Number(button.dataset.suggestion)];
        columns.push({ ...suggested, id: suggested.id || uniqueColumnId({ columns }) });
        render();
        list.lastElementChild.querySelector("input").focus();
      }
      if (button.dataset.move) {
        const index = Number(button.closest("[data-column-index]").dataset.columnIndex);
        const next = index + Number(button.dataset.move);
        [columns[index], columns[next]] = [columns[next], columns[index]];
        render();
        list.children[next].querySelector("[data-field-name]").focus();
      }
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const current = sections().find(item => item.id === sectionId);
      if (!canEditNotebook() || !current || isDeletedSection(current) || JSON.stringify(current.columns) !== original) {
        status.textContent = "The section or editing session changed. Close this dialog and reopen Fields.";
        return;
      }
      const names = new Set();
      for (const [index, column] of columns.entries()) {
        column.label = clean(column.label);
        if (!column.label || names.has(key(column.label))) {
          status.textContent = "Each field needs its own name.";
          list.children[index].querySelector("input").focus();
          return;
        }
        names.add(key(column.label));
      }
      current.columns = columns;
      try {
        await saveTaxonomy();
        dialog.close();
        await route();
      } catch (error) {
        status.textContent = error.message || "Could not save fields.";
      }
    });
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    render();
    document.body.appendChild(dialog);
    dialog.showModal();
    const index = columns.findIndex(column => column.id === columnId);
    if (index >= 0) list.children[index].querySelector("input").focus();
  }

  function renderReport() {
    const active = new Map(sections().filter(section => !isDeletedSection(section)).map(section => [section.id, section.name]));
    const known = new Set(sections().map(section => section.id));
    const records = experiments.filter(record => matchesProject(record) && !isDeletedRecord(record) &&
      (isSurgeryRecord(record) || isAntibodyRecord(record) || active.has(record.sectionId) || !known.has(record.sectionId)));
    const surgeries = records.filter(isSurgeryRecord);
    const collected = surgeries.filter(record => record.terminationDate).length;
    const antibodies = records.filter(isAntibodyRecord);
    const notes = records.filter(record => !isSurgeryRecord(record) && !isAntibodyRecord(record));
    const recent = [...records].sort((a, b) => clean(b.updatedAt).localeCompare(clean(a.updatedAt))).slice(0, 8);
    const metrics = [["Notebook records", notes.length], ["Active surgeries", surgeries.length - collected],
      ["Collected samples", collected], ["Antibodies", antibodies.length]];
    const breakdown = (title, label) => {
      const counts = new Map();
      for (const record of notes) {
        const name = label(record);
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      return `<section class="panel zn-breakdown"><h2>${title}</h2>
        ${[...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => `<div>
          <span>${escapeHtml(name)}</span><meter min="0" max="${notes.length}" value="${count}" aria-label="${escapeHtml(name)}"></meter>
          <strong>${count}</strong></div>`).join("") || "<p>No notebook records</p>"}
      </section>`;
    };
    renderShell(`<main class="page zn-report">
      <section class="page-header"><div><p class="eyebrow">Dashboard</p><h1>${escapeHtml(project || "All projects")}</h1></div>
        <div class="page-actions">${projectFilter()}
          <button class="btn" type="button" data-navigation-report data-print>${ICONS.print} Print report</button>
          <button class="btn ghost" type="button" data-navigation-report data-return>${ICONS.arrowLeft} Back to sections</button>
        </div></section>
      <p class="zn-help">${escapeHtml(formatDate(today()))} · All work areas, excluding deleted records and sections</p>
      <div class="metrics">${metrics.map(([name, value]) =>
        `<div class="metric"><div class="metric-value">${value}</div><div class="metric-label">${name}</div></div>`).join("")}</div>
      <div class="zn-breakdowns">${breakdown("Records by section", record => active.get(record.sectionId) || "Unassigned")}
        ${breakdown("Notebook status", record => record.status ? taxonomyLabel("statuses", record.status) : "Unspecified")}</div>
      <section class="panel zn-recent"><h2>Recently updated</h2>
        ${recent.map(record => `<a href="${href(record)}"><span>${escapeHtml(recordName(record))}</span>
          <small>${escapeHtml(formatDateTime(record.updatedAt))}</small></a>`).join("") || "<p>No recent activity</p>"}
      </section>
    </main>`);
    bindProject(renderReport);
    app.querySelector("[data-print]").addEventListener("click", () => window.print());
    const close = () => { reportOpen = false; renderNotebook(); };
    app.querySelector("[data-return]").addEventListener("click", close);
    app.querySelectorAll('a[href="#/"]').forEach(link => link.addEventListener("click", close));
  }

  return {
    renderNotebook, select, detailSection, unassignedNotice, bindReassignment, validateName, validateColumns,
    projectFilter, matchesProject, bindProject, projectBadge, fields, bindFields, applyFields, reportFields,
  };

})();
