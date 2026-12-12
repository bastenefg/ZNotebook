function renderLabels(labels, removable) {
  if (!labels.length) return `<span class="subtle">None</span>`;
  return `<div class="label-stack">${labels
    .map(
      (label) => `
        <span class="label-pill">
          <span>${escapeHtml(label)}</span>
          ${
            removable
              ? `<button type="button" title="Remove ${escapeHtml(
                  label,
                )}" aria-label="Remove ${escapeHtml(label)}" data-label-remove="${escapeHtml(
                  label,
                )}">${ICONS.close}</button>`
              : ""
          }
        </span>
      `,
    )
    .join("")}</div>`;
}

function iconButton({ title, icon, command, extraAttribute = "" }) {
  const commandAttribute = command ? `data-command="${command}"` : extraAttribute;
  return `
    <button class="icon-btn" type="button" title="${title}" aria-label="${title}" ${commandAttribute}>
      ${ICONS[icon]}
    </button>
  `;
}

async function renderDetailPage(id) {
  activeExperiment = await getExperiment(id);

  if (!activeExperiment) {
    location.hash = "#/";
    return;
  }

  if (isSurgeryRecord(activeExperiment)) {
    location.hash = `#/surgery/${activeExperiment.id}`;
    return;
  }

  if (isAntibodyRecord(activeExperiment)) {
    const antibodyId = activeExperiment.id;
    activeExperiment = null;
    location.hash = `#/antibody/${antibodyId}`;
    return;
  }

  if (!activeExperiment.sectionId) activeExperiment.sectionId = DEFAULT_SECTION_ID;
  if (!activeExperiment.customFields || typeof activeExperiment.customFields !== "object") {
    activeExperiment.customFields = {};
  }

  const section = NotebookNavigation.detailSection(activeExperiment);
  const deleted = isDeletedRecord(activeExperiment);
  renderShell(`
    <main class="page">
      <section class="page-header">
        <div>
          <p class="eyebrow">${escapeHtml(section.name)}</p>
          <input class="detail-title" value="${escapeHtml(
            activeExperiment.title,
          )}" aria-label="${escapeHtml(term("title"))}" data-field="title" />
        </div>
        <div class="page-actions">
          <span class="save-state" data-save-state role="status" aria-live="polite">Saved</span>
          <button class="btn ghost" type="button" data-action="export-current">${ICONS.print} Export</button>
          <a class="btn ghost" href="#/" title="Back to sections">${ICONS.arrowLeft} Back</a>
        </div>
      </section>

      ${
        deleted
          ? `<section class="deleted-notice">
              <div>
                <strong>Deleted record</strong>
                <span>This record is hidden from normal tables but still exists in storage. Restore it to make it active again.</span>
              </div>
              <button class="btn primary" type="button" data-action="restore-current">Restore</button>
            </section>`
          : ""
      }

      ${NotebookNavigation.unassignedNotice(section, activeExperiment)}
      <section class="detail-layout">
        <div class="panel editor-shell">
          ${renderEditorToolbar()}
          <article class="editor" contenteditable="true" data-placeholder="Start writing..." data-editor>${
            NotebookMedia.displayHtml(sanitizeHtml(activeExperiment.content || ""))
          }</article>
          <input class="hidden" type="file" accept="image/*" data-media-input="image" />
          <input class="hidden" type="file" accept="video/*" data-media-input="video" />
        </div>

        <aside class="panel meta-panel">
          <div class="meta-section">
            <p class="meta-title">${escapeHtml(term("details"))}</p>
            ${NotebookNavigation.fields(activeExperiment, { locked: deleted })}
          ${renderColumnInputs(section, activeExperiment, "data-detail-column")}
          </div>

          <div class="meta-section">
            <p class="meta-title">${escapeHtml(term("summary"))}</p>
            <textarea class="textarea" data-field="summary" placeholder="${escapeHtml(
              term("summary"),
            )}">${escapeHtml(activeExperiment.summary || "")}</textarea>
          </div>

          <div class="meta-section">
            <p class="meta-title">${escapeHtml(term("actions"))}</p>
            ${
              deleted
                ? `<button class="btn primary" type="button" data-action="restore-current">Restore</button>`
                : `<button class="btn danger" type="button" data-action="delete-current">Delete</button>`
            }
          </div>
        </aside>
      </section>
    </main>
  `);

  bindDetailPage(section);
  NotebookNavigation.bindFields(app, activeExperiment, scheduleSave);
  NotebookNavigation.bindReassignment(activeExperiment);
  hydrateDriveMedia(app.querySelector("[data-editor]"));
}

function renderColumnInputs(section, experiment, attributeName) {
  return section.columns.filter(column => !column.hidden || attributeName !== "data-new-column")
    .map((column) => renderColumnInput(column, experiment, attributeName)).join("");
}

function renderColumnInput(column, experiment, attributeName) {
  if (column.kind === "builtin") {
    if (column.field === "startDate") {
      return `
        <div class="field-group">
          <label class="field-label" for="startDate">${escapeHtml(column.label)}</label>
          <input id="startDate" class="field" name="startDate" type="date" value="${escapeHtml(
            experiment.startDate || "",
          )}" data-field="startDate" />
        </div>
      `;
    }
    if (column.field === "status") {
      return `
        <div class="field-group">
          <label class="field-label" for="status">${escapeHtml(column.label)}</label>
          <div class="choice-row">
            <select id="status" class="select" name="status" data-field="status">
              ${optionList(taxonomyOptions("statuses"), experiment.status)}
            </select>
            <button class="icon-btn" type="button" title="Add ${escapeHtml(
              termLower("status"),
            )}" aria-label="Add ${escapeHtml(
              termLower("status"),
            )}" data-taxonomy-add="statuses" data-target-select="#status">${ICONS.add}</button>
          </div>
        </div>
      `;
    }
    if (column.field === "outcome") {
      return `
        <div class="field-group">
          <label class="field-label" for="outcome">${escapeHtml(column.label)}</label>
          <div class="choice-row">
            <select id="outcome" class="select" name="outcome" data-field="outcome">
              ${optionList(taxonomyOptions("outcomes"), experiment.outcome)}
            </select>
            <button class="icon-btn" type="button" title="Add ${escapeHtml(
              termLower("outcome"),
            )}" aria-label="Add ${escapeHtml(
              termLower("outcome"),
            )}" data-taxonomy-add="outcomes" data-target-select="#outcome">${ICONS.add}</button>
          </div>
        </div>
      `;
    }
    if (column.field === "labels") {
      if (attributeName === "data-new-column") {
        return `
          <div class="field-group">
            <label class="field-label" for="newLabels">${escapeHtml(column.label)}</label>
            <input id="newLabels" class="field" data-label-input placeholder="comma, separated ${escapeHtml(
              termLower("labels"),
            )}" />
          </div>
        `;
      }

      return `
        <div class="field-group">
          <label class="field-label">${escapeHtml(column.label)}</label>
          <div data-labels>${renderLabels(experiment.labels || [], true)}</div>
          <div class="label-input-row field-group">
            <input class="field" data-label-input placeholder="Add ${escapeHtml(termLower("labels"))}" />
            <button class="icon-btn" type="button" title="Add ${escapeHtml(
              termLower("labels"),
            )}" aria-label="Add ${escapeHtml(termLower("labels"))}" data-label-add>${ICONS.add}</button>
          </div>
        </div>
      `;
    }
  }

  const type = column.type === "date" || column.type === "number" ? column.type : "text";
  const value = experiment.customFields && experiment.customFields[column.id];
  return `
    <div class="field-group">
      <label class="field-label" for="${attributeName}-${escapeHtml(column.id)}">${escapeHtml(
        column.label,
      )}</label>
      <input id="${attributeName}-${escapeHtml(column.id)}" class="field" type="${type}" value="${escapeHtml(
        value || "",
      )}" ${attributeName}="${escapeHtml(column.id)}" />
    </div>
  `;
}

function renderEditorToolbar() {
  return `
    <div class="editor-toolbar" role="toolbar" aria-label="Editor toolbar">
      <div class="toolbar-group">
        <select class="select" data-command-block title="Text style" aria-label="Text style">
          <option value="P">Paragraph</option>
          <option value="H2">Heading</option>
          <option value="H3">Subheading</option>
          <option value="BLOCKQUOTE">Quote</option>
          <option value="PRE">Code block</option>
        </select>
      </div>
      <div class="toolbar-group">
        ${iconButton({ title: "Bold", icon: "bold", command: "bold" })}
        ${iconButton({ title: "Italic", icon: "italic", command: "italic" })}
        ${iconButton({ title: "Underline", icon: "underline", command: "underline" })}
        ${iconButton({ title: "Strikethrough", icon: "strikethrough", command: "strikeThrough" })}
      </div>
      <div class="toolbar-group">
        ${iconButton({ title: "Bulleted list", icon: "bulletList", command: "insertUnorderedList" })}
        ${iconButton({ title: "Numbered list", icon: "orderedList", command: "insertOrderedList" })}
        ${iconButton({ title: "Outdent", icon: "outdent", command: "outdent" })}
        ${iconButton({ title: "Indent", icon: "indent", command: "indent" })}
      </div>
      <div class="toolbar-group">
        ${iconButton({ title: "Link", icon: "link", extraAttribute: "data-command-link" })}
        ${iconButton({ title: "Image", icon: "image", extraAttribute: 'data-command-media="image"' })}
        ${iconButton({ title: "Video", icon: "video", extraAttribute: 'data-command-media="video"' })}
      </div>
      <div class="toolbar-group">
        ${iconButton({ title: "Undo", icon: "undo", command: "undo" })}
        ${iconButton({ title: "Redo", icon: "redo", command: "redo" })}
        ${iconButton({ title: "Remove format", icon: "removeFormat", command: "removeFormat" })}
      </div>
    </div>
  `;
}

function syncActiveExperimentFromDetail() {
  if (!activeExperiment) return;
  app.querySelectorAll("[data-field]").forEach((field) => {
    activeExperiment[field.dataset.field] = field.value;
  });
  app.querySelectorAll("[data-detail-column]").forEach((field) => {
    activeExperiment.customFields = activeExperiment.customFields || {};
    activeExperiment.customFields[field.dataset.detailColumn] = field.value;
  });
  const editor = app.querySelector("[data-editor]");
  if (editor) activeExperiment.content = NotebookMedia.restoreSources(editor.innerHTML);
}

function reportFieldValue(column, experiment) {
  if (column.kind === "builtin") {
    if (column.field === "startDate") return formatDate(experiment.startDate);
    if (column.field === "status") return taxonomyLabel("statuses", experiment.status);
    if (column.field === "outcome") return taxonomyLabel("outcomes", experiment.outcome);
    if (column.field === "labels") return (experiment.labels || []).join(", ") || "None";
  }

  const value = experiment.customFields && experiment.customFields[column.id];
  if (!value) return "None";
  if (column.type === "date") return formatDate(value);
  return String(value);
}

function buildReportRows(section, experiment) {
  const rows = section.columns.map((column) => ({
    label: column.label,
    value: reportFieldValue(column, experiment),
  }));
  rows.push(...NotebookNavigation.reportFields(experiment));
  if (isDeletedRecord(experiment)) {
    rows.push({ label: "Deleted", value: formatDateTime(experiment.deletedAt) });
  }
  rows.push(
    { label: term("updated"), value: formatDateTime(experiment.updatedAt) },
    { label: "Created", value: formatDateTime(experiment.createdAt) },
  );
  return rows;
}

function reportHtml(section, experiment) {
  const reportRows = buildReportRows(section, experiment);
  const summary = String(experiment.summary || "").trim();
  const content = NotebookMedia.displayHtml(sanitizeHtml(experiment.content || "<p>No notes yet.</p>"));

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(experiment.title)} report</title>
    <style>
      :root {
        color-scheme: light;
        --ink: #15221b;
        --muted: #5d6e65;
        --line: #d7e0da;
        --soft: #f5f7f4;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        color: var(--ink);
        background: white;
        font-family:
          Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        line-height: 1.5;
      }

      main {
        max-width: 900px;
        margin: 0 auto;
        padding: 46px 42px 64px;
      }

      header {
        padding-bottom: 18px;
        border-bottom: 2px solid var(--ink);
      }

      .eyebrow {
        margin: 0 0 8px;
        color: var(--muted);
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      h1 {
        margin: 0;
        font-size: 34px;
        line-height: 1.15;
      }

      .meta-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0;
        margin-top: 22px;
        border: 1px solid var(--line);
      }

      .meta-item {
        min-height: 58px;
        padding: 11px 13px;
        border-right: 1px solid var(--line);
        border-bottom: 1px solid var(--line);
      }

      .meta-item:nth-child(2n) {
        border-right: 0;
      }

      .meta-label {
        display: block;
        color: var(--muted);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .meta-value {
        display: block;
        margin-top: 5px;
        font-weight: 700;
        overflow-wrap: anywhere;
      }

      section {
        margin-top: 28px;
      }

      h2 {
        margin: 0 0 10px;
        font-size: 18px;
      }

      .summary {
        margin: 0;
        padding: 14px 16px;
        border-left: 4px solid var(--ink);
        background: var(--soft);
        color: #26342d;
      }

      .notes {
        overflow-wrap: anywhere;
      }

      .notes img,
      .notes video {
        max-width: 100%;
        height: auto;
        margin: 12px 0;
        border: 1px solid var(--line);
      }

      .notes table {
        width: 100%;
        border-collapse: collapse;
      }

      .notes th,
      .notes td {
        border: 1px solid var(--line);
        padding: 8px;
      }

      @media print {
        main {
          padding: 0;
        }

        .meta-grid {
          break-inside: avoid;
        }

        .notes img,
        .notes video {
          break-inside: avoid;
        }
      }

      @media (max-width: 680px) {
        main {
          padding: 28px 18px 44px;
        }

        .meta-grid {
          grid-template-columns: 1fr;
        }

        .meta-item {
          border-right: 0;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <p class="eyebrow">${escapeHtml(section.name)} report</p>
        <h1>${escapeHtml(experiment.title)}</h1>
      </header>

      <section aria-label="Record details">
        <div class="meta-grid">
          ${reportRows
            .map(
              (row) => `
                <div class="meta-item">
                  <span class="meta-label">${escapeHtml(row.label)}</span>
                  <span class="meta-value">${escapeHtml(row.value)}</span>
                </div>
              `,
            )
            .join("")}
        </div>
      </section>

      ${
        summary
          ? `<section>
              <h2>${escapeHtml(term("summary"))}</h2>
              <p class="summary">${escapeHtml(summary)}</p>
            </section>`
          : ""
      }

      <section>
        <h2>Notes</h2>
        <div class="notes">${content}</div>
      </section>
    </main>
  </body>
</html>`;
}

function exportActiveExperiment(section) {
  return NotebookMedia.print(section);
}

function editorImageMaxWidth(editor, image) {
  const contentWidth = (element) => {
    const style = window.getComputedStyle(element);
    const horizontalPadding =
      (Number.parseFloat(style.paddingLeft) || 0) +
      (Number.parseFloat(style.paddingRight) || 0);
    return Math.max(0, element.clientWidth - horizontalPadding);
  };

  let maxWidth = contentWidth(editor);
  const parent = image.parentElement;
  if (parent && parent !== editor) {
    const parentWidth = contentWidth(parent);
    if (parentWidth) maxWidth = Math.min(maxWidth, parentWidth);
  }
  return Math.max(EDITOR_IMAGE_MIN_WIDTH, Math.floor(maxWidth));
}

function bindEditorImageResizing(editor) {
  const shell = editor.closest(".editor-shell");
  if (!shell) return;

  const overlay = document.createElement("div");
  overlay.className = "image-resize-overlay hidden";
  overlay.setAttribute("contenteditable", "false");
  overlay.innerHTML = `
    <div class="image-resize-controls" role="toolbar" aria-label="Image size">
      <output class="image-resize-size" data-image-resize-size aria-live="polite"></output>
      <button class="icon-btn compact" type="button" title="Use original image size" aria-label="Use original image size" data-image-original-size>${ICONS.restore}</button>
      <button class="icon-btn compact" type="button" title="Fit image to editor width" aria-label="Fit image to editor width" data-image-fit-width>${ICONS.expand}</button>
    </div>
    <button class="image-resize-handle" type="button" title="Drag to resize image" aria-label="Drag to resize image" data-image-resize-handle>${ICONS.moveDiagonal}</button>
  `;
  shell.appendChild(overlay);

  const controller = new AbortController();
  const { signal } = controller;
  const sizeOutput = overlay.querySelector("[data-image-resize-size]");
  const resizeHandle = overlay.querySelector("[data-image-resize-handle]");
  const resizeObserver = new ResizeObserver(() => positionOverlay());
  let selectedImage = null;
  let resizing = false;
  let resizeStartX = 0;
  let resizeStartWidth = 0;

  const renderedImageWidth = () =>
    Math.round(selectedImage?.getBoundingClientRect().width || 0);

  function positionOverlay() {
    if (!selectedImage || !selectedImage.isConnected) {
      clearSelection();
      return;
    }

    const imageRect = selectedImage.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    if (!imageRect.width || !imageRect.height) {
      overlay.classList.add("hidden");
      return;
    }

    overlay.style.left = `${imageRect.left - shellRect.left}px`;
    overlay.style.top = `${imageRect.top - shellRect.top}px`;
    overlay.style.width = `${imageRect.width}px`;
    overlay.style.height = `${imageRect.height}px`;
    overlay.classList.remove("hidden");
    const width = renderedImageWidth();
    sizeOutput.textContent = `${width} px`;
    resizeHandle.setAttribute("aria-label", `Resize image, current width ${width} pixels`);
  }

  function clearSelection() {
    if (selectedImage) resizeObserver.unobserve(selectedImage);
    selectedImage = null;
    resizing = false;
    overlay.classList.add("hidden");
    overlay.classList.remove("is-resizing");
  }

  function selectImage(image) {
    if (selectedImage !== image) {
      if (selectedImage) resizeObserver.unobserve(selectedImage);
      selectedImage = image;
      resizeObserver.observe(selectedImage);
    }
    positionOverlay();
  }

  function commitImageSize() {
    if (!selectedImage) return;
    activeExperiment.content = editor.innerHTML;
    scheduleSave();
  }

  function setImageWidth(width) {
    if (!selectedImage) return;
    const maxWidth = editorImageMaxWidth(editor, selectedImage);
    const nextWidth = Math.round(
      Math.min(maxWidth, Math.max(EDITOR_IMAGE_MIN_WIDTH, width)),
    );
    selectedImage.style.removeProperty("width");
    selectedImage.style.removeProperty("height");
    selectedImage.removeAttribute("height");
    selectedImage.setAttribute("width", String(nextWidth));
    positionOverlay();
  }

  function finishResize(event) {
    if (!resizing) return;
    resizing = false;
    overlay.classList.remove("is-resizing");
    if (resizeHandle.hasPointerCapture?.(event.pointerId)) {
      resizeHandle.releasePointerCapture(event.pointerId);
    }
    commitImageSize();
  }

  editor.addEventListener(
    "click",
    (event) => {
      const image = event.target.closest?.("img");
      if (image && editor.contains(image)) {
        event.preventDefault();
        selectImage(image);
      } else {
        clearSelection();
      }
    },
    { signal },
  );
  editor.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") clearSelection();
    },
    { signal },
  );
  editor.addEventListener(
    "load",
    (event) => {
      if (event.target === selectedImage) positionOverlay();
    },
    { capture: true, signal },
  );
  editor.addEventListener("input", () => window.requestAnimationFrame(positionOverlay), { signal });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!selectedImage || overlay.contains(event.target) || event.target === selectedImage) return;
      if (!editor.contains(event.target)) clearSelection();
    },
    { capture: true, signal },
  );
  window.addEventListener("resize", positionOverlay, { signal });

  resizeHandle.addEventListener(
    "pointerdown",
    (event) => {
      if (!selectedImage) return;
      event.preventDefault();
      event.stopPropagation();
      resizing = true;
      resizeStartX = event.clientX;
      resizeStartWidth = renderedImageWidth();
      overlay.classList.add("is-resizing");
      resizeHandle.setPointerCapture?.(event.pointerId);
    },
    { signal },
  );
  resizeHandle.addEventListener(
    "pointermove",
    (event) => {
      if (!resizing) return;
      event.preventDefault();
      setImageWidth(resizeStartWidth + event.clientX - resizeStartX);
    },
    { signal },
  );
  resizeHandle.addEventListener("pointerup", finishResize, { signal });
  resizeHandle.addEventListener("pointercancel", finishResize, { signal });
  resizeHandle.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const step = event.shiftKey ? 1 : 16;
      setImageWidth(renderedImageWidth() + (event.key === "ArrowRight" ? step : -step));
      commitImageSize();
    },
    { signal },
  );

  overlay.querySelector("[data-image-original-size]").addEventListener(
    "click",
    () => {
      if (!selectedImage) return;
      selectedImage.removeAttribute("width");
      selectedImage.removeAttribute("height");
      selectedImage.style.removeProperty("width");
      selectedImage.style.removeProperty("height");
      window.requestAnimationFrame(positionOverlay);
      commitImageSize();
    },
    { signal },
  );
  overlay.querySelector("[data-image-fit-width]").addEventListener(
    "click",
    () => {
      if (!selectedImage) return;
      setImageWidth(editorImageMaxWidth(editor, selectedImage));
      commitImageSize();
    },
    { signal },
  );

  resizeObserver.observe(editor);
  editorImageResizeCleanup = () => {
    controller.abort();
    resizeObserver.disconnect();
    overlay.remove();
  };
}

function bindDetailPage(section) {
  const editor = app.querySelector("[data-editor]");

  app.querySelectorAll("[data-field]").forEach((field) => {
    const eventName = field.tagName === "SELECT" || field.type === "date" ? "change" : "input";
    field.addEventListener(eventName, () => {
      activeExperiment[field.dataset.field] = field.value;
      scheduleSave();
    });
  });

  app.querySelectorAll("[data-detail-column]").forEach((field) => {
    const eventName = field.type === "date" ? "change" : "input";
    field.addEventListener(eventName, () => {
      activeExperiment.customFields = activeExperiment.customFields || {};
      activeExperiment.customFields[field.dataset.detailColumn] = field.value;
      scheduleSave();
    });
  });

  bindTaxonomyAddButtons(app);
  bindLabelControls();

  editor.addEventListener("input", () => {
    activeExperiment.content = editor.innerHTML;
    scheduleSave();
  });
  if (canEditNotebook()) bindEditorImageResizing(editor);

  app.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("click", () => runCommand(button.dataset.command));
  });

  app.querySelector("[data-command-block]").addEventListener("change", (event) => {
    runCommand("formatBlock", event.target.value);
    event.target.value = "P";
  });

  app.querySelector("[data-command-link]").addEventListener("click", () => {
    const url = window.prompt("Link URL");
    if (!url) return;
    runCommand("createLink", url);
  });

  app.querySelectorAll("[data-command-media]").forEach((button) => {
    button.addEventListener("mousedown", event => event.preventDefault());
    button.addEventListener("click", () => {
      const input = app.querySelector(`[data-media-input="${button.dataset.commandMedia}"]`);
      NotebookMedia.capture(input);
      input.click();
    });
  });

  app.querySelectorAll("[data-media-input]").forEach((input) => {
    input.addEventListener("change", () => insertMedia(input));
  });

  app.querySelector("[data-action='export-current']").addEventListener("click", () => {
    exportActiveExperiment(section);
  });

  app.querySelectorAll("[data-action='restore-current']").forEach((button) => {
    button.addEventListener("click", async () => {
      activeExperiment = await restoreExperimentRecord(activeExperiment);
      await loadExperiments();
      await route();
    });
  });

  app.querySelector("[data-action='delete-current']")?.addEventListener("click", async () => {
    const confirmed = window.confirm(
      `Delete "${activeExperiment.title}"? It will be hidden in the app but kept in storage for recovery.`,
    );
    if (!confirmed) return;
    activeExperiment = await markExperimentDeleted(activeExperiment);
    await loadExperiments();
    location.hash = "#/";
  });
}

function bindTaxonomyAddButtons(root) {
  root.querySelectorAll("[data-taxonomy-add]").forEach((button) => {
    button.addEventListener("click", () => {
      const kind = button.dataset.taxonomyAdd;
      const noun = kind === "statuses" ? termLower("status") : termLower("outcome");
      const label = window.prompt(`New ${noun} name`);
      const option = addTaxonomyOption(kind, label);
      if (!option) return;

      const select = root.querySelector(button.dataset.targetSelect);
      if (!select) return;

      select.innerHTML = optionList(taxonomyOptions(kind), option.value);
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
}

function bindLabelControls() {
  const input = app.querySelector("[data-label-input]");
  const button = app.querySelector("[data-label-add]");
  if (!input || !button) return;

  button.addEventListener("click", addLabel);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addLabel();
    }
  });
  bindRemoveLabelButtons();
}
