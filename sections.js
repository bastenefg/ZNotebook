function renderListPage() {
  activeExperiment = null;
  activeSurgery = null;
  NotebookNavigation.renderNotebook();
}

function renderSectionTable(section, rows = sectionRecords(section), total = rows.length) {
  const deleted = isDeletedSection(section);
  const id = escapeHtml(section.id);
  const name = escapeHtml(section.name);
  return `
    <section class="section-block ${deleted ? "deleted-section" : ""}">
      <div class="section-heading">
        <div class="section-title-row">
          <h2>${name}</h2>
          <span class="zn-total">${total} ${total === 1 ? "record" : "records"}</span>
          ${deleted ? `<span class="deleted-badge">Deleted ${escapeHtml(formatDateTime(section.deletedAt))}</span>` : ""}
        </div>
        <div class="section-actions">
          ${deleted ? `<button class="btn primary" type="button" data-action="restore-section" data-section-id="${id}">${ICONS.restore} Restore section</button>`
            : `<details class="zn-menu" name="notebook-tools">
                <summary class="btn ghost" aria-label="Manage ${name}" title="Manage section"><span aria-hidden="true">•••</span></summary>
                <div class="zn-menu-items">
                  <button class="btn ghost" type="button" data-action="manage-fields" data-section-id="${id}">${ICONS.settings} Fields</button>
                  <button class="btn ghost" type="button" data-action="add-column" data-section-id="${id}">${ICONS.add} Add column</button>
                  <button class="btn ghost" type="button" data-action="rename-section" data-section-id="${id}">${ICONS.pencil} Rename section</button>
                  <button class="btn ghost zn-delete" type="button" data-action="delete-section" data-section-id="${id}">${ICONS.trash} Delete section</button>
                </div>
              </details>
              <button class="btn primary" type="button" data-action="new-record" data-section-id="${id}" aria-label="New record in ${name}">${ICONS.add} New</button>`}
        </div>
      </div>
      <div class="experiments-table-wrap">
        ${rows.length ? renderRecordsTable(section, rows)
          : `<div class="zn-empty">${currentFilters.search ? "No matching records" : "No records yet"}</div>`}
      </div>
    </section>
  `;
}

function renderRecordsTable(section, rows) {
  const columns = section.columns.filter(column => !column.hidden);
  const showProject = rows.some(row => String(row.project ?? "").trim());
  // On small screens keep the status (or update date) in view and let each row reveal the other fields.
  const primary = columns.find(column => column.kind === "builtin" && column.field === "status");
  const layout = { columns, primary, showProject };
  return `
    <table class="experiments-table" aria-label="${escapeHtml(section.name)}">
      <thead>
        <tr>
          <th scope="col" class="zn-id-heading">ID</th>
          <th scope="col" class="zn-record">Record</th>
          ${showProject ? '<th class="zn-extra" scope="col">Project</th>' : ""}
          ${columns.map(column => renderColumnHeader(section, column, column === primary)).join("")}
          <th class="${primary ? "zn-extra" : "zn-key"}" scope="col">${escapeHtml(term("updated"))}</th>
          <th class="zn-reveal" scope="col"><span class="zn-sr">More fields</span></th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(record => renderRecordRow(record, layout)).join("")}
      </tbody>
    </table>
  `;
}

function renderColumnHeader(section, column, primary) {
  const style = primary ? "zn-key" : "zn-extra";
  if (isDeletedSection(section)) return `<th class="${style}" scope="col">${escapeHtml(column.label)}</th>`;
  return `<th class="managed-th ${style}" scope="col">
    <button type="button" class="zn-column" data-action="manage-fields" data-section-id="${escapeHtml(section.id)}"
      data-column-id="${escapeHtml(column.id)}" aria-label="Manage field ${escapeHtml(column.label)}">
      <span>${escapeHtml(column.label)}</span> ${ICONS.chevron}
    </button></th>`;
}

function renderRecordRow(experiment, { columns, primary, showProject }) {
  const deleted = isDeletedRecord(experiment);
  const id = escapeHtml(experiment.id);
  const title = escapeHtml(experiment.title);
  const note = deleted ? `Deleted ${formatDateTime(experiment.deletedAt)}`
    : experiment.summary || NotebookIndex.preview(experiment).slice(0, 300);
  const project = escapeHtml(experiment.project || "");
  const expandable = columns.length || showProject || note;
  return `
    <tr class="experiment-row ${deleted ? "deleted-record" : ""}" data-record-href="#/record/${id}">
      <td class="zn-id">${id}</td>
      <td class="zn-record">
        <a class="row-link" href="#/record/${id}">${title}</a>
        ${deleted ? '<span class="deleted-badge">Deleted</span>' : ""}
        ${note ? `<span class="row-note">${escapeHtml(note)}</span>` : ""}
      </td>
      ${showProject ? `<td class="zn-extra zn-project-cell" data-label="Project">${project || "—"}</td>` : ""}
      ${columns.map(column =>
        `<td class="${column === primary ? "zn-key" : "zn-extra"}" data-label="${escapeHtml(column.label)}">${renderColumnValue(column, experiment)}</td>`
      ).join("")}
      <td class="zn-updated ${primary ? "zn-extra" : "zn-key"}" data-label="${escapeHtml(term("updated"))}">${formatUpdated(experiment.updatedAt)}</td>
      <td class="zn-reveal">${expandable ? `<button type="button" class="icon-btn" data-row-fields aria-label="More fields for ${title}" aria-expanded="false">${ICONS.chevron}</button>` : ""}</td>
    </tr>
  `;
}

function renderColumnValue(column, experiment) {
  if (column.kind === "builtin") {
    if (column.field === "startDate") return escapeHtml(formatDate(experiment.startDate));
    if (column.field === "status") {
      return `<span class="pill ${classFor("status", experiment.status)}"><span>${escapeHtml(
        taxonomyLabel("statuses", experiment.status),
      )}</span></span>`;
    }
    if (column.field === "outcome") {
      return `<span class="pill ${classFor("outcome", experiment.outcome)}"><span>${escapeHtml(
        taxonomyLabel("outcomes", experiment.outcome),
      )}</span></span>`;
    }
    if (column.field === "labels") return renderLabels(experiment.labels || [], false);
  }

  const value = experiment.customFields && experiment.customFields[column.id];
  if (!value) return `<span class="subtle">-</span>`;
  if (column.type === "date") return escapeHtml(formatDate(value));
  return escapeHtml(String(value));
}

function openLabelDialog() {
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog wide-dialog" data-label-form>
      <h2>Edit labels</h2>
      <div class="settings-grid">
        ${LABEL_FIELDS.map(
          (field) => `
            <div class="field-group">
              <label class="field-label" for="label-${field.key}">${escapeHtml(field.label)}</label>
              <input id="label-${field.key}" class="field" name="${field.key}" value="${escapeHtml(
                term(field.key),
              )}" />
            </div>
          `,
        ).join("")}
      </div>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Save</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-label-form]");
  wireDialogClose(dialog);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const previousLabels = Object.fromEntries(Object.keys(BUILTIN_COLUMNS).map(key => [key, term(key)]));
    taxonomy.labels = taxonomy.labels || {};

    LABEL_FIELDS.forEach((field) => {
      const value = String(data.get(field.key) || "").trim();
      if (!value || value === DEFAULT_FIELD_LABELS[field.key]) {
        delete taxonomy.labels[field.key];
        return;
      }
      taxonomy.labels[field.key] = value;
    });

    syncBuiltinColumnLabels(previousLabels);
    saveTaxonomy();
    dialog.remove();
    await route();
  });
}

function syncBuiltinColumnLabels(previousLabels) {
  sections().forEach((section) => {
    section.columns = section.columns.map((column) => {
      if (column.kind !== "builtin" || column.label !== previousLabels[column.field]) return column;
      return { ...column, label: term(column.field) };
    });
  });
}

function openRenameSectionDialog(sectionId) {
  const section = sections().find((item) => item.id === sectionId);
  if (!section || isDeletedSection(section)) return;

  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog" data-rename-section-form>
      <h2>Rename section</h2>
      <div class="field-group">
        <label class="field-label" for="renameSectionName">Section name</label>
        <input id="renameSectionName" class="field" name="name" required value="${escapeHtml(
          section.name,
        )}" />
      </div>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Save</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-rename-section-form]");
  const nameInput = dialog.querySelector("#renameSectionName");
  nameInput.focus();
  nameInput.select();
  nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
  wireDialogClose(dialog);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = String(new FormData(form).get("name") || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!name) return;

    const duplicate = sections().some(
      (item) =>
        item.id !== section.id &&
        !isDeletedSection(item) &&
        item.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      nameInput.setCustomValidity("An active section already uses this name.");
      nameInput.reportValidity();
      return;
    }

    nameInput.setCustomValidity("");
    section.name = name;
    saveTaxonomy();
    dialog.remove();
    await route();
  });
}

async function deleteSection(sectionId) {
  const section = sections().find((item) => item.id === sectionId);
  if (!section || isDeletedSection(section)) return;

  const count = experiments.filter((experiment) => experiment.sectionId === section.id).length;
  const recordsLabel = `${count} ${count === 1 ? "record" : "records"}`;
  const confirmed = window.confirm(
    `Delete the "${section.name}" section and hide its ${recordsLabel}? Nothing will be permanently deleted. You can recover it with "Show deleted sections".`,
  );
  if (!confirmed) return;

  section.deletedAt = now();
  saveTaxonomy();
  await route();
}

async function restoreSection(sectionId) {
  const section = sections().find((item) => item.id === sectionId);
  if (!section || !isDeletedSection(section)) return;

  if (sections().some(item => !isDeletedSection(item) && item.name.toLowerCase() === section.name.toLowerCase())) {
    window.alert("Another section already has this name. Rename the active section before restoring this one.");
    return;
  }
  delete section.deletedAt;
  if (!sections().some(isDeletedSection)) currentFilters.showDeletedSections = false;
  saveTaxonomy();
  await route();
}

function openSectionDialog() {
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog" data-section-form>
      <h2>Add section</h2>
      <div class="field-group">
        <label class="field-label" for="sectionName">Section name</label>
        <input id="sectionName" class="field" name="name" required placeholder="Meeting notes" />
      </div>
      <div class="field-group">
        <label class="field-label">Starting columns</label>
        <div class="checkbox-grid">
          ${Object.keys(BUILTIN_COLUMNS)
            .map(
              (key) => `
                <label class="check-row">
                  <input type="checkbox" name="builtin" value="${key}" ${
                    key === "startDate" || key === "labels" ? "checked" : ""
                  } />
                  <span>${escapeHtml(term(key))}</span>
                </label>
              `,
            )
            .join("")}
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="sectionColumns">Extra columns</label>
        <input id="sectionColumns" class="field" name="columns" placeholder="Attendees, Decision, Owner" />
      </div>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Create</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-section-form]");
  dialog.querySelector("#sectionName").focus();
  wireDialogClose(dialog);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    if (!name) return;

    const used = new Set(sections().map((section) => section.id));
    const section = {
      id: uniquePrefixedId("section", name, used),
      name,
      columns: data
        .getAll("builtin")
        .map((key) => ({ ...BUILTIN_COLUMNS[key], label: term(key) })),
    };

    String(data.get("columns") || "")
      .split(",")
      .map((label) => label.trim())
      .filter(Boolean)
      .forEach((label) => {
        section.columns.push({
          id: uniqueColumnId(section, label),
          kind: "custom",
          label,
          type: "text",
        });
      });

    if (!NotebookNavigation.validateColumns(section.columns, form.querySelector("[name=columns]"))) return;
    if (!NotebookNavigation.validateName(name, form.querySelector("[name=name]"))) return;
    NotebookNavigation.select(section.id);
    taxonomy.sections = [...sections(), section];
    saveTaxonomy();
    dialog.remove();
    await route();
  });
}

function openColumnDialog(sectionId) {
  const section = sectionById(sectionId);
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog" data-column-form>
      <h2>Add column</h2>
      <div class="field-group">
        <label class="field-label" for="columnKind">Column</label>
        <select id="columnKind" class="select" name="kind">
          <option value="custom">Custom column</option>
          ${Object.keys(BUILTIN_COLUMNS)
            .filter((key) => !section.columns.some((column) => column.id === key))
            .map((key) => `<option value="${key}">${escapeHtml(term(key))}</option>`)
            .join("")}
        </select>
      </div>
      <div class="field-group" data-custom-column-fields>
        <label class="field-label" for="columnLabel">Column label</label>
        <input id="columnLabel" class="field" name="label" placeholder="Owner" />
      </div>
      <div class="field-group" data-custom-column-fields>
        <label class="field-label" for="columnType">Column type</label>
        <select id="columnType" class="select" name="type">
          ${optionList(CUSTOM_FIELD_TYPES, "text")}
        </select>
      </div>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Add</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-column-form]");
  const kindSelect = dialog.querySelector("#columnKind");
  const labelInput = dialog.querySelector("#columnLabel");
  labelInput.focus();
  wireDialogClose(dialog);
  kindSelect.addEventListener("change", () => {
    const showCustom = kindSelect.value === "custom";
    dialog.querySelectorAll("[data-custom-column-fields]").forEach((field) => {
      field.classList.toggle("hidden", !showCustom);
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const kind = String(data.get("kind") || "custom");

    if (kind !== "custom") {
      section.columns.push({ ...BUILTIN_COLUMNS[kind], label: term(kind) });
    } else {
      const label = String(data.get("label") || "").trim();
      if (!label) return;
      if (!NotebookNavigation.validateColumns([...section.columns, { label }], labelInput)) return;
      section.columns.push({
        id: uniqueColumnId(section, label),
        kind: "custom",
        label,
        type: validFieldType(data.get("type")),
      });
    }

    saveTaxonomy();
    dialog.remove();
    await route();
  });
}

function uniqueColumnId(section) {
  // Never reuse a name-derived ID. A renamed or retired field can still own values.
  let id;
  do { id = `field-${uid()}`; } while (section.columns.some(column => column.id === id));
  return id;
}
