function surgeryRecords({ includeDeleted = false } = {}) {
  return experiments.filter(
    (record) => isSurgeryRecord(record) && (includeDeleted || !isDeletedRecord(record)),
  );
}

function surgeryStorageLocked() {
  return Boolean(driveSettings.configuredByHost && !driveState.connected && !importedLocalOnly);
}

function requireSurgeryStorage() {
  if (!surgeryStorageLocked()) return true;
  openDriveDialog();
  return false;
}

function surgeryStorageNoticeMarkup() {
  if (!surgeryStorageLocked()) return "";
  return `
    <section class="storage-notice">
      <div>
        <strong>Connect Drive before adding or editing surgery records</strong>
        <span>This keeps card photos and procedure details in the shared private storage rather than only on this device.</span>
      </div>
      <button class="btn primary" type="button" data-action="connect-surgery-storage">${ICONS.drive} Connect Drive</button>
    </section>
  `;
}

function bindSurgeryStorageNotice(root = app) {
  root.querySelector("[data-action='connect-surgery-storage']")?.addEventListener("click", openDriveDialog);
}

function surgeryMatchesSearch(record, query) {
  if (!query) return true;
  return [
    record.project,
    record.title,
    record.surgeryDate,
    record.plannedEndpointDays,
    calculatePlannedTerminationDate(record.surgeryDate, record.plannedEndpointDays),
    record.surgeryNotes,
    record.terminationDate,
    record.terminationNotes,
    record.dateOfBirth,
    record.animalSex,
    record.surgeonName,
    inflammationLabel(record.inflammationStatus),
    record.inflammationNotes,
    ...(record.histologySlides || []).map(slide => slide.name),
  ]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

function surgerySortDate(record, view, sortBy) {
  if (sortBy === "termination") {
    return view === "collected"
      ? record.terminationDate
      : calculatePlannedTerminationDate(record.surgeryDate, record.plannedEndpointDays);
  }
  return record.surgeryDate;
}

function compareSurgeryRecords(a, b, view, sortBy, direction) {
  if (sortBy === "endpoint-range") {
    const aDays = surgeryEndpointDays(a, view), bDays = surgeryEndpointDays(b, view);
    if (aDays === null && bDays !== null) return 1;
    if (aDays !== null && bDays === null) return -1;
    const order = (aDays ?? 0) - (bDays ?? 0);
    return (direction === "desc" ? -order : order) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  }
  const aDate = surgerySortDate(a, view, sortBy);
  const bDate = surgerySortDate(b, view, sortBy);
  if (aDate && !bDate) return -1;
  if (!aDate && bDate) return 1;

  const dateOrder =
    direction === "asc"
      ? (aDate || "").localeCompare(bDate || "")
      : (bDate || "").localeCompare(aDate || "");
  return (
    dateOrder ||
    (b.updatedAt || "").localeCompare(a.updatedAt || "") ||
    a.title.localeCompare(b.title)
  );
}

function renderSurgeryPhotoImage(photo, className = "") {
  const normalized = normalizeSurgeryPhoto(photo);
  if (!normalized) return "";
  const sourceAttribute = normalized.dataUrl
    ? `src="${escapeHtml(normalized.dataUrl)}"`
    : "";
  const driveAttributes = normalized.driveFileId
    ? `data-drive-file-id="${escapeHtml(normalized.driveFileId)}" data-drive-mime="${escapeHtml(
        normalized.mimeType,
      )}"`
    : "";
  return `<img class="${className}" ${sourceAttribute} ${driveAttributes} alt="${escapeHtml(
    normalized.name,
  )}" />`;
}

function renderSurgeryThumbnail(record) {
  const photo = record.surgeryPhotos[0] || record.terminationPhotos[0];
  if (!photo) return `<div class="surgery-thumbnail empty-thumbnail">${ICONS.camera}</div>`;
  return `<div class="surgery-thumbnail">${renderSurgeryPhotoImage(photo, "surgery-thumbnail-image")}</div>`;
}

function renderSurgeryRow(record, collected) {
  const deleted = isDeletedRecord(record);
  const surgeryPhotoCount = record.surgeryPhotos.length;
  const collectionPhotoCount = record.terminationPhotos.length;
  const elapsedDays = collected
    ? daysBetweenDates(record.surgeryDate, record.terminationDate)
    : null;
  const plannedTerminationDate = collected
    ? ""
    : calculatePlannedTerminationDate(record.surgeryDate, record.plannedEndpointDays);
  return `
    <a class="surgery-row ${deleted ? "deleted-surgery" : ""}" href="#/surgery/${escapeHtml(
      record.id,
    )}">
      ${renderSurgeryThumbnail(record)}
      <div class="surgery-row-main">
        <div class="surgery-row-heading">
          <strong>${escapeHtml(record.title)}</strong>
          <span class="pill ${
            deleted ? "surgery-deleted" : collected ? "sample-collected" : "surgery-active"
          }">${deleted ? "Deleted" : collected ? "Collected" : "Active"}</span>
        </div>
        ${NotebookNavigation.projectBadge(record)}
        <span class="surgery-row-note">${escapeHtml(
          deleted
            ? `Deleted ${formatDateTime(record.deletedAt)}`
            : record.surgeryNotes || (collected ? record.terminationNotes : "No surgical notes"),
        )}</span>
        <span class="surgery-row-animal">${escapeHtml([
          record.animalSex,
          record.dateOfBirth ? `Age: ${formatAnimalAge(record)}` : "",
          record.surgeonName ? `Surgeon: ${record.surgeonName}` : "",
        ].filter(Boolean).join(" · "))}</span>
        ${collected ? `<span class="surgery-row-animal">Inflammation: ${escapeHtml(inflammationLabel(record.inflammationStatus))} · ${record.histologySlides.length} histology slides</span>` : ""}
      </div>
      <dl class="surgery-row-meta">
        <div>
          <dt>Surgery</dt>
          <dd>${escapeHtml(formatDate(record.surgeryDate))}</dd>
        </div>
        ${
          collected
            ? `<div><dt>Collected</dt><dd>${escapeHtml(formatDate(record.terminationDate))}</dd></div>`
            : ""
        }
        ${
          collected
            ? `<div class="surgery-duration"><dt>Days from surgery</dt><dd>${escapeHtml(
                formatElapsedDays(elapsedDays),
              )}</dd></div>`
            : ""
        }
        ${
          !collected
            ? `<div class="surgery-endpoint ${
                normalizeEndpointDays(record.plannedEndpointDays) === null ? "is-unset" : ""
              }"><dt>Endpoint</dt><dd>${escapeHtml(
                formatEndpointDays(record.plannedEndpointDays),
              )}</dd></div>`
            : ""
        }
        ${
          !collected
            ? `<div class="surgery-planned-date ${
                plannedTerminationDate ? "" : "is-unset"
              }" data-planned-termination-date="${escapeHtml(
                plannedTerminationDate,
              )}"><dt>Termination date</dt><dd>${escapeHtml(
                plannedTerminationDate ? formatDate(plannedTerminationDate) : "Not set",
              )}</dd></div>`
            : ""
        }
        <div>
          <dt>Photos</dt>
          <dd>${surgeryPhotoCount + collectionPhotoCount}</dd>
        </div>
      </dl>
      <span class="surgery-row-arrow" aria-hidden="true">${ICONS.arrowRight}</span>
    </a>
  `;
}

function renderSurgeryList(records, view, sortBy) {
  let previousRange;
  return records.map(record => {
    const range = surgeryEndpointRange(record, view);
    const heading = sortBy === "endpoint-range" && range !== previousRange
      ? `<h2 class="surgery-range-heading" data-endpoint-range="${escapeHtml(range)}">${escapeHtml(endpointRangeLabel(range))}</h2>` : "";
    previousRange = range;
    return heading + renderSurgeryRow(record, view === "collected");
  }).join("");
}

function surgeryCsv(records, view) {
  const headers = ["record_id", "surgery_name", "surgery_date", "date_of_birth", "age_at_surgery_days",
    "animal_sex", "surgeon_name", "planned_endpoint_days", "planned_termination_date", "termination_date",
    "actual_endpoint_days", "endpoint_range", "inflammation_status", "inflammation_notes", "surgery_notes",
    "collection_notes", "histology_slide_count", "histology_slide_names", "histology_slide_drive_ids", "deleted_at",
    "project", "related_record_ids"];
  const cell = value => {
    let text = String(value ?? "");
    // Keep user-entered values from executing as spreadsheet formulas.
    if (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = records.map(record => [record.id, record.title, record.surgeryDate, record.dateOfBirth,
    animalAgeAtSurgery(record), record.animalSex, record.surgeonName, record.plannedEndpointDays,
    calculatePlannedTerminationDate(record.surgeryDate, record.plannedEndpointDays), record.terminationDate,
    record.terminationDate ? surgeryEndpointDays(record, "collected") : "",
    surgeryEndpointRange(record, view) === "unknown" ? "" : surgeryEndpointRange(record, view),
    record.inflammationStatus, record.inflammationNotes, record.surgeryNotes, record.terminationNotes,
    record.histologySlides.length, record.histologySlides.map(slide => slide.name).join("; "),
    record.histologySlides.map(slide => slide.driveFileId).filter(Boolean).join("; "), record.deletedAt,
    record.project, (record.relatedRecordIds || []).join("; ")]);
  return [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n");
}

function exportSurgeriesCsv(records, view) {
  const blob = new Blob(["\uFEFF", surgeryCsv(records, view)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `surgeries-${view}-${today()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderSurgeriesPage(view = "active") {
  activeExperiment = null;
  activeSurgery = null;
  const selectedView = view === "collected" ? "collected" : "active";
  const allSurgeries = surgeryRecords({ includeDeleted: true }).filter(NotebookNavigation.matchesProject);
  const liveSurgeries = allSurgeries.filter((record) => !isDeletedRecord(record));
  const activeRecords = liveSurgeries.filter((record) => !record.terminationDate);
  const collectedRecords = liveSurgeries.filter((record) => Boolean(record.terminationDate));
  const deletedRecords = allSurgeries.filter(
    (record) =>
      isDeletedRecord(record) &&
      (selectedView === "collected" ? Boolean(record.terminationDate) : !record.terminationDate),
  );
  const liveRecords = selectedView === "collected" ? collectedRecords : activeRecords;
  const sourceRecords = surgeryFilters.showDeleted
    ? [...liveRecords, ...deletedRecords]
    : liveRecords;
  const query = surgeryFilters.search.trim().toLowerCase();
  const sortBy = ["termination", "endpoint-range"].includes(surgeryFilters.sortBy[selectedView])
    ? surgeryFilters.sortBy[selectedView] : "performed";
  const sortDirection = surgeryFilters.sortDirection[selectedView] === "asc" ? "asc" : "desc";
  const visibleRecords = sourceRecords
    .filter((record) => surgeryMatchesSearch(record, query))
    .sort((a, b) => compareSurgeryRecords(a, b, selectedView, sortBy, sortDirection));

  renderShell(`
    <main class="page surgeries-page">
      <section class="page-header">
        <div>
          <p class="eyebrow">Animal procedures</p>
          <h1>Surgeries</h1>
        </div>
        <div class="page-actions surgery-page-actions">
          <button class="btn ghost" type="button" data-action="export-surgeries-csv" ${visibleRecords.length ? "" : "disabled"} title="Export records in the current view and search">${ICONS.download} Export CSV</button>
          <button class="btn ghost" type="button" data-action="new-surgery-manual">${ICONS.add} Add manually</button>
          <button class="btn primary" type="button" data-action="take-surgery-photo">${ICONS.camera} Take picture</button>
        </div>
      </section>

      ${surgeryStorageNoticeMarkup()}

      <input class="hidden" type="file" accept="image/*" capture="environment" data-surgery-page-camera />

      <section class="surgery-controls" aria-label="Surgery records">
        <nav class="view-tabs" aria-label="Surgery status">
          <a class="view-tab ${selectedView === "active" ? "active" : ""}" href="#/surgeries" ${
            selectedView === "active" ? 'aria-current="page"' : ""
          }>
            <span>Active surgeries</span><strong>${activeRecords.length}</strong>
          </a>
          <a class="view-tab ${selectedView === "collected" ? "active" : ""}" href="#/surgeries/collected" ${
            selectedView === "collected" ? 'aria-current="page"' : ""
          }>
            <span>Collected samples</span><strong>${collectedRecords.length}</strong>
          </a>
        </nav>
        ${NotebookNavigation.projectFilter()}
        <div class="surgery-list-tools">
          <div class="search-control surgery-search">
            ${ICONS.search}
            <input class="field" type="search" aria-label="Search surgeries" placeholder="Search surgeries" value="${escapeHtml(
              surgeryFilters.search,
            )}" data-surgery-search />
          </div>
          <div class="surgery-sort-control">
            <label class="surgery-sort-label" for="surgerySort">Sort by</label>
            <select id="surgerySort" class="select" data-surgery-sort>
              <option value="performed" ${sortBy === "performed" ? "selected" : ""}>Date performed</option>
              <option value="termination" ${sortBy === "termination" ? "selected" : ""}>Termination date</option>
              <option value="endpoint-range" ${sortBy === "endpoint-range" ? "selected" : ""}>Endpoint range</option>
            </select>
            <button class="icon-btn" type="button" title="${
              sortBy === "endpoint-range" ? (sortDirection === "desc" ? "Longest endpoints first" : "Shortest endpoints first") : (sortDirection === "desc" ? "Latest dates first" : "Earliest dates first")
            }" aria-label="${
              sortBy === "endpoint-range" ? (sortDirection === "desc" ? "Sort longest endpoints first" : "Sort shortest endpoints first") : (sortDirection === "desc" ? "Sort latest dates first" : "Sort earliest dates first")
            }" data-surgery-sort-direction>${
              sortDirection === "desc" ? ICONS.arrowDown : ICONS.arrowUp
            }</button>
          </div>
          ${
            deletedRecords.length
              ? `<label class="filter-toggle surgery-deleted-toggle">
                  <input type="checkbox" data-surgery-show-deleted ${
                    surgeryFilters.showDeleted ? "checked" : ""
                  } />
                  <span>Show deleted (${deletedRecords.length})</span>
                </label>`
              : ""
          }
        </div>
      </section>

      ${sortBy === "endpoint-range" ? `<p class="surgery-range-help">${selectedView === "collected" ? "Actual days from surgery to collection" : "Planned endpoint days"}: 0–7, 8–14, 15–28, &gt;28. Missing or invalid durations appear last.</p>` : ""}
      <div class="panel surgery-list">
        ${
          visibleRecords.length
            ? renderSurgeryList(visibleRecords, selectedView, sortBy)
            : `<div class="empty surgery-empty">
                <div class="empty-icon">${selectedView === "collected" ? ICONS.checkCircle : ICONS.clipboard}</div>
                <div>
                  <strong>${query ? "No matching procedures" : selectedView === "collected" ? "No collected samples yet" : "No active surgeries yet"}</strong>
                  <span>${query ? "Try a different search." : selectedView === "collected" ? "Terminated procedures will move here automatically." : "Take a picture of a surgery card to add the first procedure."}</span>
                </div>
                ${
                  !query && selectedView === "active"
                    ? `<button class="btn primary" type="button" data-action="take-surgery-photo">${ICONS.camera} Take picture</button>`
                    : ""
                }
              </div>`
        }
      </div>
    </main>
  `);

  NotebookNavigation.bindProject(() => renderSurgeriesPage(selectedView));
  const cameraInput = app.querySelector("[data-surgery-page-camera]");
  app.querySelector("[data-action='export-surgeries-csv']").addEventListener("click", () => exportSurgeriesCsv(visibleRecords, selectedView));
  app.querySelectorAll("[data-action='take-surgery-photo']").forEach((button) => {
    button.addEventListener("click", () => {
      if (requireSurgeryStorage()) cameraInput.click();
    });
  });
  app.querySelector("[data-action='new-surgery-manual']").addEventListener("click", () => {
    if (requireSurgeryStorage()) openNewSurgeryDialog();
  });
  cameraInput.addEventListener("change", () => {
    const files = Array.from(cameraInput.files || []);
    cameraInput.value = "";
    if (files.length) openNewSurgeryDialog(files);
  });
  app.querySelector("[data-surgery-search]").addEventListener("input", (event) => {
    surgeryFilters.search = event.target.value;
    renderSurgeriesPage(selectedView);
    const search = app.querySelector("[data-surgery-search]");
    search.focus();
    search.setSelectionRange(search.value.length, search.value.length);
  });
  app.querySelector("[data-surgery-sort]").addEventListener("change", (event) => {
    surgeryFilters.sortBy[selectedView] =
      ["termination", "endpoint-range"].includes(event.target.value) ? event.target.value : "performed";
    if (event.target.value === "endpoint-range") surgeryFilters.sortDirection[selectedView] = "asc";
    renderSurgeriesPage(selectedView);
    app.querySelector("[data-surgery-sort]").focus();
  });
  app.querySelector("[data-surgery-sort-direction]").addEventListener("click", () => {
    surgeryFilters.sortDirection[selectedView] = sortDirection === "desc" ? "asc" : "desc";
    renderSurgeriesPage(selectedView);
    app.querySelector("[data-surgery-sort-direction]").focus();
  });
  app.querySelector("[data-surgery-show-deleted]")?.addEventListener("change", (event) => {
    surgeryFilters.showDeleted = event.target.checked;
    renderSurgeriesPage(selectedView);
    app.querySelector("[data-surgery-show-deleted]")?.focus();
  });
  bindSurgeryStorageNotice();
  hydrateDriveMedia(app.querySelector(".surgeries-page"));
}

function pendingPhotoControlsMarkup() {
  return `
    <div class="pending-photo-actions">
      <button class="btn" type="button" data-action="pending-camera">${ICONS.camera} Take picture</button>
      <button class="btn ghost" type="button" data-action="pending-gallery">${ICONS.image} Choose photos</button>
    </div>
    <input class="hidden" type="file" accept="image/*" capture="environment" data-pending-input="camera" />
    <input class="hidden" type="file" accept="image/*" multiple data-pending-input="gallery" />
    <div class="pending-photo-grid" data-pending-photos></div>
  `;
}

function createPendingPhotoManager(dialog, initialFiles = []) {
  let files = Array.from(initialFiles).filter(isImageFile);
  let previewUrls = [];
  const preview = dialog.querySelector("[data-pending-photos]");

  const render = () => {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    previewUrls = files.map((file) => URL.createObjectURL(file));
    preview.innerHTML = files.length
      ? files
          .map(
            (file, index) => `
              <figure class="pending-photo">
                <img src="${previewUrls[index]}" alt="${escapeHtml(file.name || "Selected photo")}" />
                <figcaption title="${escapeHtml(file.name || "Selected photo")}">${escapeHtml(
                  file.name || `Photo ${index + 1}`,
                )}</figcaption>
                <button class="icon-btn compact danger-ghost" type="button" title="Remove photo" aria-label="Remove ${escapeHtml(
                  file.name || `photo ${index + 1}`,
                )}" data-pending-remove="${index}">${ICONS.close}</button>
              </figure>
            `,
          )
          .join("")
      : `<p class="pending-photo-empty">No photos selected yet.</p>`;
  };

  dialog.querySelector("[data-action='pending-camera']").addEventListener("click", () => {
    dialog.querySelector("[data-pending-input='camera']").click();
  });
  dialog.querySelector("[data-action='pending-gallery']").addEventListener("click", () => {
    dialog.querySelector("[data-pending-input='gallery']").click();
  });
  dialog.querySelectorAll("[data-pending-input]").forEach((input) => {
    input.addEventListener("change", () => {
      files.push(...Array.from(input.files || []).filter(isImageFile));
      input.value = "";
      render();
    });
  });
  preview.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pending-remove]");
    if (!button) return;
    files.splice(Number(button.dataset.pendingRemove), 1);
    render();
  });

  render();
  return {
    files: () => [...files],
    cleanup: () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      previewUrls = [];
    },
  };
}

function openNewSurgeryDialog(initialFiles = []) {
  if (!requireSurgeryStorage()) return;
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog surgery-dialog" data-new-surgery-form>
      <div class="dialog-heading">
        <div>
          <p class="eyebrow">New procedure</p>
          <h2>Add surgery</h2>
        </div>
        <button class="icon-btn" type="button" title="Close" aria-label="Close" data-dialog-close>${ICONS.close}</button>
      </div>
      <div class="field-group">
        <label class="field-label" for="surgeryName">Surgery name</label>
        <input id="surgeryName" class="field" name="title" required placeholder="Animal ID or procedure name" />
      </div>
      <div class="field-group">
        <label class="field-label" for="surgeryDate">Surgery date</label>
        <input id="surgeryDate" class="field" name="surgeryDate" type="date" required value="${today()}" data-surgery-date-input />
      </div>
      ${NotebookNavigation.fields()}
      ${surgeryAnimalFieldsMarkup({ surgeryDate: today() })}
      <div class="field-group">
        <label class="field-label" for="surgeryEndpointDays">Desired endpoint (days)</label>
        <input id="surgeryEndpointDays" class="field" name="plannedEndpointDays" type="number" min="0" step="1" inputmode="numeric" placeholder="Days" data-endpoint-days-input />
        <output class="planned-termination-preview" for="surgeryDate surgeryEndpointDays">
          <span>Planned termination</span>
          <strong data-planned-termination-value>Not set</strong>
        </output>
      </div>
      <div class="field-group">
        <label class="field-label" for="surgeryNotes">Surgical notes</label>
        <textarea id="surgeryNotes" class="textarea surgery-notes-input" name="surgeryNotes" placeholder="Record observations or follow-up notes"></textarea>
      </div>
      <div class="field-group">
        <span class="field-label">Surgery card photos</span>
        ${pendingPhotoControlsMarkup()}
      </div>
      <p class="save-state dialog-save-state" role="status" aria-live="polite" data-surgery-dialog-status></p>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Save surgery</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-new-surgery-form]");
  NotebookNavigation.bindFields(form);
  const status = dialog.querySelector("[data-surgery-dialog-status]");
  const submit = form.querySelector("[type='submit']");
  const photoManager = createPendingPhotoManager(dialog, initialFiles);
  wireDialogClose(dialog, photoManager.cleanup);
  bindPlannedTerminationPreview(form);
  bindAnimalAgePreview(form);
  dialog.querySelector("#surgeryName").focus();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const surgery = createSurgery({
      title: String(data.get("title") || "").trim(),
      surgeryDate: String(data.get("surgeryDate") || today()),
      dateOfBirth: String(data.get("dateOfBirth") || ""),
      animalSex: String(data.get("animalSex") || ""),
      surgeonName: String(data.get("surgeonName") || "").trim(),
      plannedEndpointDays: data.get("plannedEndpointDays"),
      surgeryNotes: String(data.get("surgeryNotes") || "").trim(),
    });
    NotebookNavigation.applyFields(form, surgery);
    const files = photoManager.files();
    submit.disabled = true;
    form.inert = true;
    status.textContent = "Saving surgery...";
    let savedLocally = false;

    try {
      await trackSurgeryUpload(async () => {
        await saveExperimentRecord(surgery);
        savedLocally = true;
        await appendSurgeryPhotos(surgery, "surgeryPhotos", files, (index, total) => {
          status.textContent = `Uploading photo ${index} of ${total}...`;
        });
      });
      await loadExperiments();
      photoManager.cleanup();
      dialog.remove();
      location.hash = `#/surgery/${surgery.id}`;
    } catch (error) {
      console.error(error);
      submit.disabled = false;
      status.textContent = "Save failed";
      if (savedLocally) {
        await loadExperiments();
        photoManager.cleanup();
        dialog.remove();
        if (driveState.connected) handleDriveError(error);
        else window.alert(`The surgery was saved locally, but some photos could not be stored: ${error.message || String(error)}`);
        location.hash = `#/surgery/${surgery.id}`;
      } else {
        if (driveState.connected) {
          handleDriveError(error);
          status.textContent = "Reconnect Drive, then try saving again.";
          openDriveDialog();
        } else {
          window.alert(error.message || String(error));
        }
      }
    } finally { form.inert = false; }
  });
}

function renderSurgeryGallery(photos, emptyMessage) {
  if (!photos.length) {
    return `
      <div class="surgery-gallery-empty">
        ${ICONS.camera}
        <strong>No photos yet</strong>
        <span>${escapeHtml(emptyMessage)}</span>
      </div>
    `;
  }

  return `
    <div class="surgery-gallery">
      ${photos
        .map(
          (photo, index) => `
            <figure class="surgery-photo-card">
              <button type="button" data-view-surgery-photo title="Open ${escapeHtml(
                photo.name,
              )}" aria-label="Open ${escapeHtml(photo.name)}">
                ${renderSurgeryPhotoImage(photo, "surgery-photo-image")}
              </button>
              <figcaption>${escapeHtml(photo.name || `Photo ${index + 1}`)}</figcaption>
            </figure>
          `,
        )
        .join("")}
    </div>
  `;
}

function bindSurgeryPhotoLightbox(root) {
  NotebookMedia.bindLightbox(root);
}

async function renderSurgeryDetailPage(id) {
  const record = await getExperiment(id);
  if (!record || !isSurgeryRecord(record)) {
    location.hash = "#/surgeries";
    return;
  }

  activeExperiment = null;
  activeSurgery = normalizeSurgeryRecord(record);
  const collected = Boolean(activeSurgery.terminationDate);
  const deleted = isDeletedRecord(activeSurgery);
  const elapsedDays = collected
    ? daysBetweenDates(activeSurgery.surgeryDate, activeSurgery.terminationDate)
    : null;
  const plannedTerminationDate = collected
    ? ""
    : calculatePlannedTerminationDate(
        activeSurgery.surgeryDate,
        activeSurgery.plannedEndpointDays,
      );
  const storageLocked = surgeryStorageLocked();
  const recordLocked = storageLocked || deleted;
  renderShell(`
    <main class="page surgery-detail-page">
      <section class="page-header surgery-detail-header">
        <div>
          <p class="eyebrow">${
            deleted ? "Deleted surgery" : collected ? "Collected sample" : "Active surgery"
          }</p>
          <div class="detail-heading-line">
            <h1>${escapeHtml(activeSurgery.title)}</h1>
            <span class="pill ${
              deleted ? "surgery-deleted" : collected ? "sample-collected" : "surgery-active"
            }">${deleted ? "Deleted" : collected ? "Collected" : "Active"}</span>
          </div>
        </div>
        <div class="page-actions">
          <span class="save-state" data-surgery-save-state role="status" aria-live="polite">${
            deleted ? "Read only" : "Saved"
          }</span>
          <a class="btn ghost" href="${collected ? "#/surgeries/collected" : "#/surgeries"}">${ICONS.arrowLeft} Back</a>
          ${
            deleted
              ? ""
              : `<button class="btn danger" type="button" data-action="delete-surgery">${ICONS.trash} Delete surgery</button>`
          }
        </div>
      </section>

      ${surgeryStorageNoticeMarkup()}

      ${
        deleted
          ? `<section class="deleted-notice">
              <div>
                <strong>Deleted surgery</strong>
                <span>This surgery is hidden from normal lists but its details and photos remain in storage.</span>
              </div>
              <button class="btn primary" type="button" data-action="restore-surgery">${ICONS.restore} Restore surgery</button>
            </section>`
          : ""
      }

      <section class="surgery-detail-grid">
        <div class="surgery-photo-section">
          <div class="subsection-heading">
            <div>
              <p class="eyebrow">Procedure record</p>
              <h2>Surgery card</h2>
            </div>
            <div class="subsection-actions">
              <button class="btn ghost" type="button" data-action="choose-surgery-photo" ${
                recordLocked ? "disabled" : ""
              }>${ICONS.image} Add photos</button>
              <button class="btn" type="button" data-action="capture-surgery-photo" ${
                recordLocked ? "disabled" : ""
              }>${ICONS.camera} Take picture</button>
            </div>
          </div>
          ${renderSurgeryGallery(
            activeSurgery.surgeryPhotos,
            "Take a picture of the completed surgery card or choose one from this device.",
          )}
        </div>

        <form class="panel surgery-details-panel" data-surgery-details-form>
          <div class="field-group">
            <label class="field-label" for="detailSurgeryName">Surgery name</label>
            <input id="detailSurgeryName" class="field" name="title" required ${
              recordLocked ? "disabled" : ""
            } value="${escapeHtml(
              activeSurgery.title,
            )}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="detailSurgeryDate">Surgery date</label>
            <input id="detailSurgeryDate" class="field" name="surgeryDate" type="date" required ${
              recordLocked ? "disabled" : ""
            } value="${escapeHtml(
              activeSurgery.surgeryDate,
            )}" data-surgery-date-input />
          </div>
          ${NotebookNavigation.fields(activeSurgery, { locked: recordLocked })}
          ${surgeryAnimalFieldsMarkup(activeSurgery, "detail", recordLocked)}
          ${
            !collected
              ? `<div class="field-group">
                  <label class="field-label" for="detailEndpointDays">Desired endpoint (days)</label>
                  <input id="detailEndpointDays" class="field" name="plannedEndpointDays" type="number" min="0" step="1" inputmode="numeric" placeholder="Days" ${
                    recordLocked ? "disabled" : ""
                  } value="${escapeHtml(activeSurgery.plannedEndpointDays ?? "")}" data-endpoint-days-input />
                  <output class="planned-termination-preview" for="detailSurgeryDate detailEndpointDays">
                    <span>Planned termination</span>
                    <strong data-planned-termination-value>${escapeHtml(
                      plannedTerminationDate ? formatDate(plannedTerminationDate) : "Not set",
                    )}</strong>
                  </output>
                </div>`
              : ""
          }
          <div class="field-group">
            <label class="field-label" for="detailSurgeryNotes">Surgical notes</label>
            <textarea id="detailSurgeryNotes" class="textarea surgery-notes-input" name="surgeryNotes" ${
              recordLocked ? "disabled" : ""
            } placeholder="Record observations or follow-up notes">${escapeHtml(
              activeSurgery.surgeryNotes,
            )}</textarea>
          </div>
          <div class="form-actions">
            <button class="btn primary" type="submit" ${recordLocked ? "disabled" : ""}>Save changes</button>
          </div>
        </form>
      </section>

      <input class="hidden" type="file" accept="image/*" capture="environment" data-detail-surgery-camera ${
        recordLocked ? "disabled" : ""
      } />
      <input class="hidden" type="file" accept="image/*" multiple data-detail-surgery-gallery ${
        recordLocked ? "disabled" : ""
      } />

      ${
        collected
          ? `<section class="collection-section">
              <div class="subsection-heading collection-heading">
                <div>
                  <p class="eyebrow">Tissue collection</p>
                  <h2>Collected sample</h2>
                </div>
                <button class="btn ghost" type="button" data-action="edit-termination" ${
                  recordLocked ? "disabled" : ""
                }>${ICONS.pencil} Edit collection details</button>
              </div>
              <div class="collection-summary">
                <div class="collection-date-block">
                  <span>Termination date</span>
                  <strong>${escapeHtml(formatDate(activeSurgery.terminationDate))}</strong>
                </div>
                <div class="collection-duration-block">
                  <span>Days from surgery</span>
                  <strong>${escapeHtml(formatElapsedDays(elapsedDays))}</strong>
                  <span>Endpoint range: ${escapeHtml(endpointRangeLabel(surgeryEndpointRange(activeSurgery, "collected")))}</span>
                </div>
                <div class="collection-notes-block">
                  <span>Termination and collection notes</span>
                  <p>${escapeHtml(activeSurgery.terminationNotes || "No termination notes added.")}</p>
                </div>
              </div>
              <div class="collection-assessment panel">
                <h3>Inflammation assessment</h3>
                <strong>${escapeHtml(inflammationLabel(activeSurgery.inflammationStatus))}</strong>
                <p>${escapeHtml(activeSurgery.inflammationNotes || "No inflammation notes added.")}</p>
              </div>
              ${renderSurgeryGallery(
                activeSurgery.terminationPhotos,
                "Add tissue, collection, or termination record photos.",
              )}
              <div class="histology-section">
                <div class="subsection-heading">
                  <div><h2>Histology slides</h2><p class="surgery-range-help">Upload original images, PDF, TIFF, SVS, NDPI, or MRXS files. Up to 25 MiB per file.</p></div>
                  <button class="btn ghost" type="button" data-action="upload-histology" ${recordLocked ? "disabled" : ""}>${ICONS.upload} Upload slides</button>
                </div>
                <input class="hidden" type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.tif,.tiff,.pdf,.svs,.ndpi,.mrxs" multiple data-histology-input ${recordLocked ? "disabled" : ""} />
                <p class="save-state" role="status" aria-live="polite" data-histology-upload-status></p>
                <div data-histology-gallery>${renderHistologySlides(activeSurgery.histologySlides)}</div>
              </div>
            </section>`
          : `<section class="collection-callout">
              <div class="collection-callout-icon">${ICONS.checkCircle}</div>
              <div>
                <strong>Ready to record tissue collection?</strong>
                <span>Enter the termination date, notes, and any collection photos. This procedure will move to Collected samples.</span>
              </div>
              <button class="btn primary" type="button" data-action="terminate-surgery" ${
                recordLocked ? "disabled" : ""
              }>Terminate &amp; collect</button>
            </section>`
      }
    </main>
  `);

  const detailsForm = app.querySelector("[data-surgery-details-form]");
  NotebookNavigation.bindFields(detailsForm, activeSurgery);
  bindPlannedTerminationPreview(detailsForm);
  bindAnimalAgePreview(detailsForm, activeSurgery);
  detailsForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (deleted || !requireSurgeryStorage() || !detailsForm.reportValidity()) return;
    const surgery = surgeryFromDetailsForm(activeSurgery, detailsForm);
    const button = detailsForm.querySelector("[type='submit']");
    button.disabled = true;
    setSurgerySaveState("Saving...");

    try {
      await trackSurgeryUpload(() => saveExperimentRecord(surgery));
      await loadExperiments();
      if (location.hash === `#/surgery/${surgery.id}`) await renderSurgeryDetailPage(surgery.id);
    } catch (error) {
      console.error(error);
      setSurgerySaveState("Save failed");
      if (driveState.connected) handleDriveError(error);
      else window.alert(error.message || String(error));
    } finally {
      button.disabled = false;
    }
  });

  const cameraInput = app.querySelector("[data-detail-surgery-camera]");
  const galleryInput = app.querySelector("[data-detail-surgery-gallery]");
  app.querySelector("[data-action='capture-surgery-photo']").addEventListener("click", () => cameraInput.click());
  app.querySelector("[data-action='choose-surgery-photo']").addEventListener("click", () => galleryInput.click());
  [cameraInput, galleryInput].forEach((input) => {
    input.addEventListener("change", async () => {
      const files = Array.from(input.files || []);
      input.value = "";
      if (files.length) await addPhotosToActiveSurgery("surgeryPhotos", files);
    });
  });

  app.querySelector("[data-action='terminate-surgery']")?.addEventListener("click", () => {
    if (detailsForm.reportValidity()) openTerminationDialog(surgeryFromDetailsForm(activeSurgery, detailsForm), false);
  });
  app.querySelector("[data-action='edit-termination']")?.addEventListener("click", () => {
    if (detailsForm.reportValidity()) openTerminationDialog(surgeryFromDetailsForm(activeSurgery, detailsForm), true);
  });
  const slideInput = app.querySelector("[data-histology-input]");
  app.querySelector("[data-action='upload-histology']")?.addEventListener("click", () => {
    if (detailsForm.reportValidity()) slideInput.click();
  });
  slideInput?.addEventListener("change", async () => {
    const files = Array.from(slideInput.files || []);
    slideInput.value = "";
    if (!files.length || recordLocked || !requireSurgeryStorage() || !detailsForm.reportValidity()) return;
    const surgery = surgeryFromDetailsForm(activeSurgery, detailsForm);
    const page = app.querySelector(".surgery-detail-page");
    const status = page.querySelector("[data-histology-upload-status]");
    const originalSlideCount = surgery.histologySlides.length;
    page.inert = true;
    try {
      await appendHistologySlides(surgery, files, (index, total) => {
        status.textContent = `Uploading slide ${index} of ${total}…`;
      });
      await loadExperiments();
      if (location.hash === `#/surgery/${surgery.id}`) await renderSurgeryDetailPage(surgery.id);
    } catch (error) {
      // Keep the form and any successfully attached files available for retry.
      if (location.hash === `#/surgery/${surgery.id}`) {
        activeSurgery = surgery;
        const savedCount = surgery.histologySlides.length - originalSlideCount;
        status.textContent = `Upload stopped: ${error.message || String(error)} ${savedCount} of ${files.length} slides saved. Select the remaining files to retry.`;
        const gallery = page.querySelector("[data-histology-gallery]");
        gallery.innerHTML = renderHistologySlides(surgery.histologySlides);
        bindHistologyDownloads(gallery, surgery);
        hydrateDriveMedia(gallery);
      }
    } finally { page.inert = false; updateConnectionUi(); }
  });
  app.querySelector("[data-action='delete-surgery']")?.addEventListener("click", async (event) => {
    if (!requireSurgeryStorage()) return;
    const confirmed = window.confirm(
      `Delete "${activeSurgery.title}"? It will disappear from surgery lists but remain in storage for recovery.`,
    );
    if (!confirmed) return;

    const button = event.currentTarget;
    button.disabled = true;
    setSurgerySaveState("Deleting...");
    try {
      activeSurgery = await markExperimentDeleted(activeSurgery);
      await loadExperiments();
      location.hash = collected ? "#/surgeries/collected" : "#/surgeries";
    } catch (error) {
      console.error(error);
      button.disabled = false;
      setSurgerySaveState("Delete failed");
      if (driveState.connected) handleDriveError(error);
      else window.alert(error.message || String(error));
    }
  });
  app.querySelector("[data-action='restore-surgery']")?.addEventListener("click", async (event) => {
    if (!requireSurgeryStorage()) return;
    const button = event.currentTarget;
    button.disabled = true;
    setSurgerySaveState("Restoring...");
    try {
      activeSurgery = await restoreExperimentRecord(activeSurgery);
      await loadExperiments();
      await renderSurgeryDetailPage(activeSurgery.id);
    } catch (error) {
      console.error(error);
      button.disabled = false;
      setSurgerySaveState("Restore failed");
      if (driveState.connected) handleDriveError(error);
      else window.alert(error.message || String(error));
    }
  });
  bindSurgeryStorageNotice();
  bindSurgeryPhotoLightbox(app.querySelector(".surgery-detail-page"));
  bindHistologyDownloads(app.querySelector(".surgery-detail-page"), activeSurgery);
  hydrateDriveMedia(app.querySelector(".surgery-detail-page"));
}

function surgeryFromDetailsForm(record, form) {
  const data = new FormData(form);
  const surgery = normalizeSurgeryRecord({ ...record,
    title: String(data.get("title") || "").trim(),
    surgeryDate: String(data.get("surgeryDate") || ""),
    dateOfBirth: String(data.get("dateOfBirth") || ""),
    animalSex: String(data.get("animalSex") || ""),
    surgeonName: String(data.get("surgeonName") || "").trim(),
    plannedEndpointDays: record.terminationDate ? record.plannedEndpointDays : data.get("plannedEndpointDays"),
    surgeryNotes: String(data.get("surgeryNotes") || "").trim(),
    updatedAt: now(),
  });
  NotebookNavigation.applyFields(form, surgery);
  return surgery;
}

function setSurgerySaveState(label) {
  const state = app.querySelector("[data-surgery-save-state]");
  if (state) state.textContent = label;
}

async function addPhotosToActiveSurgery(field, files) {
  if (!activeSurgery || !requireSurgeryStorage()) return;
  const page = app.querySelector(".surgery-detail-page");
  const form = page.querySelector("[data-surgery-details-form]");
  if (!form.reportValidity()) return;
  const surgery = surgeryFromDetailsForm(activeSurgery, form);
  page.inert = true;
  try {
    await appendSurgeryPhotos(surgery, field, files, (index, total) => {
      setSurgerySaveState(`Uploading photo ${index} of ${total}...`);
    });
    await loadExperiments();
    if (location.hash === `#/surgery/${surgery.id}`) await renderSurgeryDetailPage(surgery.id);
  } catch (error) {
    console.error(error);
    if (location.hash === `#/surgery/${surgery.id}`) activeSurgery[field] = surgery[field];
    setSurgerySaveState("Upload failed");
    if (driveState.connected) handleDriveError(error);
    else window.alert(error.message || String(error));
  } finally { page.inert = false; updateConnectionUi(); }
}

function openTerminationDialog(surgery, editing) {
  if (!requireSurgeryStorage()) return;
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog surgery-dialog" data-termination-form>
      <div class="dialog-heading">
        <div>
          <p class="eyebrow">Tissue collection</p>
          <h2>${editing ? "Edit collection details" : "Terminate procedure"}</h2>
        </div>
        <button class="icon-btn" type="button" title="Close" aria-label="Close" data-dialog-close>${ICONS.close}</button>
      </div>
      <p class="dialog-copy">${
        editing
          ? "Update the termination record or attach more collection photos."
          : "This moves the procedure from Active surgeries to Collected samples."
      }</p>
      <div class="field-group">
        <label class="field-label" for="terminationDate">Termination date</label>
        <input id="terminationDate" class="field" name="terminationDate" type="date" min="${escapeHtml(
          surgery.surgeryDate,
        )}" required value="${escapeHtml(surgery.terminationDate || today())}" />
      </div>
      <div class="field-group">
        <label class="field-label" for="terminationNotes">Termination and collection notes</label>
        <textarea id="terminationNotes" class="textarea surgery-notes-input" name="terminationNotes" placeholder="Record sample IDs and collection notes">${escapeHtml(
          surgery.terminationNotes,
        )}</textarea>
      </div>
      <div class="field-group">
        <label class="field-label" for="inflammationStatus">Inflammation assessment</label>
        <select id="inflammationStatus" class="select" name="inflammationStatus">
          <option value="">Not assessed</option>
          ${INFLAMMATION_STATUSES.map(option => `<option value="${option.value}" ${surgery.inflammationStatus === option.value ? "selected" : ""}>${option.label}</option>`).join("")}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="inflammationNotes">Inflammation notes</label>
        <textarea id="inflammationNotes" class="textarea surgery-notes-input" name="inflammationNotes" placeholder="Optional assessment notes">${escapeHtml(surgery.inflammationNotes)}</textarea>
      </div>
      <div class="field-group">
        <span class="field-label">Collection photos</span>
        ${pendingPhotoControlsMarkup()}
      </div>
      <p class="save-state dialog-save-state" role="status" aria-live="polite" data-termination-status></p>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">${editing ? "Save changes" : "Mark terminated"}</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-termination-form]");
  const status = dialog.querySelector("[data-termination-status]");
  const submit = form.querySelector("[type='submit']");
  const photoManager = createPendingPhotoManager(dialog);
  wireDialogClose(dialog, photoManager.cleanup);
  dialog.querySelector("#terminationDate").focus();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const files = photoManager.files();
    submit.disabled = true;
    form.inert = true;
    status.textContent = "Saving collection record...";
    surgery.terminationDate = normalizedRecordDate(data.get("terminationDate"), today());
    surgery.terminationNotes = String(data.get("terminationNotes") || "").trim();
    surgery.inflammationStatus = String(data.get("inflammationStatus") || "");
    surgery.inflammationNotes = String(data.get("inflammationNotes") || "").trim();
    surgery.terminatedAt = surgery.terminatedAt || now();
    surgery.updatedAt = now();

    try {
      await trackSurgeryUpload(async () => {
        await saveExperimentRecord(surgery);
        await appendSurgeryPhotos(surgery, "terminationPhotos", files, (index, total) => {
          status.textContent = `Uploading photo ${index} of ${total}...`;
        });
      });
      await loadExperiments();
      photoManager.cleanup();
      dialog.remove();
      if (editing) await renderSurgeryDetailPage(surgery.id);
      else location.hash = "#/surgeries/collected";
    } catch (error) {
      console.error(error);
      submit.disabled = false;
      status.textContent = "Save failed";
      if (driveState.connected) handleDriveError(error);
      else window.alert(error.message || String(error));
    } finally { form.inert = false; }
  });
}

const HISTOLOGY_MAX_FILE_BYTES = 25 * 1024 * 1024;
const HISTOLOGY_FILE_MIME_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  tif: "image/tiff",
  tiff: "image/tiff",
  pdf: "application/pdf",
  svs: "application/octet-stream",
  ndpi: "application/octet-stream",
  mrxs: "application/octet-stream",
};

function normalizeHistologySlide(slide) {
  if (!slide || typeof slide !== "object") return null;
  const driveFileId = String(slide.driveFileId || "").trim();
  const candidateDataUrl = String(slide.dataUrl || "").trim();
  const dataMatch = candidateDataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif|tiff)|application\/(?:pdf|octet-stream));base64,([a-z0-9+/]*={0,2})$/i);
  const dataUrl = dataMatch ? candidateDataUrl : "";
  if (!driveFileId && !dataUrl) return null;
  const name = String(slide.name || "Histology slide");
  const extension = name.split(".").pop().toLowerCase();
  const candidateMime = String(slide.mimeType || "").toLowerCase();
  const mimeType = dataMatch
    ? dataMatch[1].toLowerCase()
    : Object.values(HISTOLOGY_FILE_MIME_TYPES).includes(candidateMime)
      ? candidateMime
      : Object.prototype.hasOwnProperty.call(HISTOLOGY_FILE_MIME_TYPES, extension)
        ? HISTOLOGY_FILE_MIME_TYPES[extension]
        : "application/octet-stream";
  const size = slide.size == null || slide.size === "" ? NaN : Number(slide.size);
  return {
    id: String(slide.id || uid()),
    name,
    mimeType,
    size: Number.isSafeInteger(size) && size >= 0 ? size : null,
    driveFileId,
    dataUrl,
    createdAt: String(slide.createdAt || now()),
  };
}

function validateHistologyFile(file) {
  const name = String(file?.name || "The selected file");
  const extension = name.split(".").pop().toLowerCase();
  const mimeType = Object.prototype.hasOwnProperty.call(HISTOLOGY_FILE_MIME_TYPES, extension)
    ? HISTOLOGY_FILE_MIME_TYPES[extension] : "";
  if (!mimeType) {
    throw new Error(`${name}: choose a PNG, JPEG, WebP, GIF, TIFF, PDF, SVS, NDPI, or MRXS file.`);
  }
  const suppliedMime = String(file.type || "").toLowerCase();
  const aliases = { "image/jpg": "image/jpeg", "image/x-tiff": "image/tiff" };
  const normalizedMime = aliases[suppliedMime] || suppliedMime;
  const isWholeSlide = ["svs", "ndpi", "mrxs"].includes(extension);
  if (normalizedMime && normalizedMime !== "application/octet-stream" && normalizedMime !== mimeType &&
      !(isWholeSlide && normalizedMime === "image/tiff")) {
    throw new Error(`${name}: the file type does not match its extension. Choose a supported slide file.`);
  }
  if (!Number.isSafeInteger(file.size) || file.size <= 0) {
    throw new Error(`${name}: the file is empty or could not be read.`);
  }
  if (file.size > HISTOLOGY_MAX_FILE_BYTES) {
    throw new Error(`${name}: histology uploads are limited to 25 MiB per file. Choose a smaller slide export.`);
  }
  return mimeType;
}

async function storeHistologySlide(recordId, file) {
  if (surgeryStorageLocked()) throw new Error("Connect Drive before uploading slides.");
  const mimeType = validateHistologyFile(file);
  const metadata = { id: uid(), name: file.name, mimeType, size: file.size, createdAt: now() };
  if (driveState.connected) {
    const uploaded = await driveUploadAsset(recordId, file);
    if (!uploaded?.id) throw new Error(`${file.name}: storage did not confirm the uploaded slide.`);
    return normalizeHistologySlide({ ...metadata, driveFileId: uploaded.id });
  }
  // Some browsers leave TIFF/whole-slide MIME types empty. Keep the original
  // bytes and use the validated extension's MIME type for the local data URL.
  const dataUrl = (await fileToDataUrl(file)).replace(/^data:[^,]*,/, `data:${mimeType};base64,`);
  const slide = normalizeHistologySlide({ ...metadata, dataUrl });
  if (!slide) throw new Error(`${file.name}: the slide could not be stored.`);
  return slide;
}

function trackSurgeryUpload(upload) {
  const operation = Promise.resolve().then(upload);
  surgeryUploadOperations.add(operation);
  updateConnectionUi();
  const finish = () => { surgeryUploadOperations.delete(operation); updateConnectionUi(); };
  operation.then(finish, finish);
  return operation;
}

function appendHistologySlides(record, files, onProgress = () => {}) {
  return trackSurgeryUpload(() => appendHistologySlidesNow(record, files, onProgress));
}

async function appendHistologySlidesNow(record, files, onProgress = () => {}) {
  requireEditorLease();
  const selectedFiles = Array.from(files || []);
  selectedFiles.forEach(validateHistologyFile);
  const usingDrive = driveState.connected;
  for (let index = 0; index < selectedFiles.length; index += 1) {
    if (usingDrive && !driveState.connected) throw new Error("Drive disconnected. Reconnect before uploading the remaining slides.");
    onProgress(index + 1, selectedFiles.length);
    const slide = await storeHistologySlide(record.id, selectedFiles[index]);
    const previousSlides = Array.isArray(record.histologySlides) ? record.histologySlides : [];
    const previousUpdatedAt = record.updatedAt;
    record.histologySlides = [...previousSlides, slide];
    record.updatedAt = now();
    try {
      await saveExperimentRecord(record);
    } catch (error) {
      record.histologySlides = previousSlides;
      record.updatedAt = previousUpdatedAt;
      throw error;
    }
  }
  return record;
}

function renderHistologySlides(slides) {
  const normalizedSlides = (Array.isArray(slides) ? slides : []).map(normalizeHistologySlide).filter(Boolean);
  const content = normalizedSlides.length
    ? `<div class="histology-slides">${normalizedSlides.map((slide) => {
        const previewable = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(slide.mimeType);
        const sizeLabel = slide.size === null ? "" : slide.size >= 1024 * 1024
          ? `${(slide.size / (1024 * 1024)).toFixed(1)} MiB`
          : `${Math.max(1, Math.ceil(slide.size / 1024))} KiB`;
        return `<div class="histology-slide">
          ${previewable ? renderSurgeryPhotoImage(slide, "surgery-photo-image histology-slide-preview") : `<span class="histology-slide-icon" aria-hidden="true">${ICONS.fileText}</span>`}
          <div class="histology-slide-details">
            <strong>${escapeHtml(slide.name)}</strong>
            <span class="subtle">${escapeHtml([slide.mimeType === "application/octet-stream" ? "Whole-slide file" : slide.mimeType.split("/").pop().toUpperCase(), sizeLabel].filter(Boolean).join(" · "))}</span>
          </div>
          <button class="btn ghost" type="button" data-download-histology="${escapeHtml(slide.id)}" aria-label="Download ${escapeHtml(slide.name)}">${ICONS.download} Download</button>
        </div>`;
      }).join("")}</div>`
    : `<div class="surgery-gallery-empty">${ICONS.fileText}<strong>No histology slides yet</strong><span>Upload slide images, PDFs, or whole-slide files for this sample.</span></div>`;
  return `${content}<p class="save-state" role="status" aria-live="polite" data-histology-download-status></p>`;
}

function bindHistologyDownloads(root, record) {
  const slides = (Array.isArray(record.histologySlides) ? record.histologySlides : []).map(normalizeHistologySlide).filter(Boolean);
  root.querySelectorAll("[data-download-histology]").forEach((button) => {
    button.addEventListener("click", async () => {
      const slide = slides.find((item) => item.id === button.dataset.downloadHistology);
      if (!slide || button.disabled) return;
      const status = root.querySelector("[data-histology-download-status]");
      button.disabled = true;
      if (status) status.textContent = `Preparing ${slide.name}...`;
      try {
        if (!slide.dataUrl && !driveState.connected && !importedLocalOnly) throw new Error("Connect Drive to download this slide.");
        const url = slide.dataUrl || await driveBlobUrl(slide.driveFileId);
        const link = document.createElement("a");
        link.href = url;
        link.download = slide.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        if (status) status.textContent = `Download started: ${slide.name}`;
      } catch (error) {
        if (status) status.textContent = `Download failed: ${error.message || String(error)}`;
      } finally {
        button.disabled = false;
      }
    });
  });
}

async function storeSurgeryPhoto(recordId, file) {
  if (surgeryStorageLocked()) throw new Error("Connect Drive before uploading photos.");
  if (!isImageFile(file)) throw new Error(`${file?.name || "The selected file"} is not an image.`);

  if (driveState.connected) {
    const uploaded = await driveUploadAsset(recordId, file);
    return normalizeSurgeryPhoto({
      id: uid(),
      name: file.name || uploaded.name || "Surgery photo",
      mimeType: uploaded.mimeType || file.type || "image/jpeg",
      driveFileId: uploaded.id,
      createdAt: now(),
    });
  }

  return normalizeSurgeryPhoto({
    id: uid(),
    name: file.name || "Surgery photo",
    mimeType: file.type || "image/jpeg",
    dataUrl: await fileToDataUrl(file),
    createdAt: now(),
  });
}

function appendSurgeryPhotos(record, field, files, onProgress = () => {}) {
  return trackSurgeryUpload(() => appendSurgeryPhotosNow(record, field, files, onProgress));
}

async function appendSurgeryPhotosNow(record, field, files, onProgress = () => {}) {
  const imageFiles = Array.from(files || []).filter(isImageFile);
  record[field] = Array.isArray(record[field]) ? record[field] : [];
  const usingDrive = driveState.connected;

  for (let index = 0; index < imageFiles.length; index += 1) {
    if (usingDrive && !driveState.connected) throw new Error("Drive disconnected. Reconnect before uploading the remaining photos.");
    onProgress(index + 1, imageFiles.length);
    const photo = await storeSurgeryPhoto(record.id, imageFiles[index]);
    if (!photo) continue;
    record[field].push(photo);
    record.updatedAt = now();
    await saveExperimentRecord(record);
  }
  return record;
}
