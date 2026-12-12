globalThis.NotebookBackup = (() => {
  "use strict";
  // Binary archive layout: fixed ASCII header, UTF-8 JSON manifest, original
  // blobs in manifest order. Blob.slice avoids a huge base64 JSON allocation.
  const magic = "ZNOTEBOOK/1\n";
  const headerBytes = magic.length + 16 + 64 + 1;
  const localKey = "labbook-import-local-only";

  function restoredAsset(id) {
    return new Promise((resolve, reject) => {
      const request = db.transaction("restoredAssets").objectStore("restoredAssets").get(id);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => request.result instanceof Blob ? resolve(request.result)
        : reject(new Error("The local restore does not contain this attachment. Use a full backup."));
    });
  }

  function inspect(records) {
    const references = new Map();
    let external = 0;
    let missing = 0;
    const add = (id, size) => {
      if (typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Invalid attachment reference.");
      const previous = references.get(id);
      if (size && previous && size !== previous) throw new Error("Conflicting sizes for an attachment.");
      references.set(id, size || previous || null);
    };
    for (const record of records) {
      for (const field of NotebookMedia.fields) {
        for (const file of record[field] || []) {
          if (file?.driveFileId) add(file.driveFileId, file.size);
          else if (!file?.dataUrl) throw new Error("A photo or slide is missing its file reference.");
        }
      }
      if (!record.content) continue;
      const template = document.createElement("template");
      template.innerHTML = record.content;
      for (const node of template.content.querySelectorAll("img, video, source")) {
        const src = node.getAttribute("src")?.trim() || "";
        const id = node.dataset.driveFileId;
        if (id) {
          if (src.startsWith("drive-asset:") && src.slice(12) !== id) throw new Error("Mismatched attachment reference.");
          add(id);
        } else if (/^drive-asset:/i.test(src)) {
          throw new Error("A media item is missing its Drive identifier.");
        } else if (/^https?:\/\//i.test(src)) {
          external++;
        } else if (!/^data:/i.test(src) && (src || !node.querySelector("source"))) {
          missing++;
        }
      }
    }
    return { references, external, missing };
  }

  async function snapshot() {
    await waitForLocalSaves();
    const records = new Map((await getAllExperiments()).map(record => [record.id, record]));
    failedLocalWrites.forEach(({ record }) => records.set(record.id, record));
    return { app: DEFAULT_FIELD_LABELS.appName, version: 1, exportedAt: now(),
      taxonomy: structuredClone(taxonomy), records: [...records.values()] };
  }

  function download(blob, filename) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  async function exportJson() {
    try {
      const data = await snapshot();
      download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `znotebook-backup-${today()}.json`);
    } catch (error) {
      window.alert(`Could not export JSON. ${error.message}`);
    }
  }

  function requireLocalMedia(missing) {
    if (missing) throw new Error(`${missing} missing or temporary media reference(s) cannot be archived. Attach the original files or use a JSON snapshot with links only.`);
  }

  async function createArchive(data, progress = () => {}, signal) {
    const initial = inspect(data.records);
    requireLocalMedia(initial.missing);
    if (initial.external && !window.confirm(`This notebook contains ${initial.external} external media link(s). The linked bytes will not be downloaded and may become unavailable. All Drive originals will be included. Create a Drive backup with external links?`)) {
      throw new DOMException("External links were not accepted.", "AbortError");
    }
    const originals = new Map();
    const attachments = [];
    const records = [];
    const session = driveState;
    const local = importedLocalOnly;
    // Convert local data URLs in the archive copy only. No upload occurs.
    for (const record of data.records) {
      signal?.throwIfAborted();
      const extracted = await NotebookMedia.extractEmbedded(record, async (_, file) => {
        const id = `embedded_${await NotebookMedia.digest(file)}`;
        originals.set(id, file);
        return { id };
      });
      records.push(extracted.record);
    }
    const { references, external, missing } = inspect(records);
    requireLocalMedia(missing);
    const parts = [];
    for (const [id, expectedSize] of references) {
      signal?.throwIfAborted();
      if (session !== driveState || local !== importedLocalOnly) throw new Error("The storage session changed. Start the backup again.");
      progress(`Checking original ${parts.length + 1} of ${references.size}…`);
      let original;
      try {
        original = originals.get(id) || await NotebookMedia.attachment(id, { signal, fresh: true });
      } catch (error) {
        if (error.name === "AbortError") throw error;
        throw new Error(`Missing or unreadable original ${parts.length + 1} of ${references.size}. ${error.message}`);
      }
      if (!original.size || (expectedSize && Number(expectedSize) !== original.size)) throw new Error("An original has an unexpected file size.");
      const sha256 = await NotebookMedia.digest(original);
      attachments.push({ id, size: original.size, mimeType: original.type, sha256 });
      parts.push(original);
    }
    const manifest = new Blob([JSON.stringify({ ...data, format: "znotebook-full", records, attachments, externalMediaCount: external })]);
    const header = `${magic}${String(manifest.size).padStart(16,"0")}${await NotebookMedia.digest(manifest)}\n`;
    signal?.throwIfAborted();
    return new Blob([header, manifest, ...parts], { type: "application/octet-stream" });
  }

  async function readArchive(file, progress = () => {}, signal) {
    const header = await file.slice(0, headerBytes).text();
    if (!header.startsWith(magic) || !/^\d{16}[a-f0-9]{64}\n$/.test(header.slice(magic.length))) {
      throw new Error("This file is not a supported ZNotebook full backup.");
    }
    const length = Number(header.slice(magic.length, magic.length + 16));
    let offset = headerBytes + length;
    if (!Number.isSafeInteger(offset) || !length || offset > file.size) throw new Error("Truncated backup manifest.");
    const manifest = file.slice(headerBytes, offset);
    if (await NotebookMedia.digest(manifest) !== header.slice(-65,-1)) throw new Error("The backup manifest failed its checksum.");
    const data = JSON.parse(await manifest.text());
    if (data.format !== "znotebook-full" || data.version !== 1 || !Array.isArray(data.records) ||
        !Array.isArray(data.attachments) || !Array.isArray(data.taxonomy?.sections)) throw new Error("Invalid backup manifest.");
    const { references, external, missing } = inspect(data.records);
    requireLocalMedia(missing);
    if (external !== (data.externalMediaCount ?? 0)) throw new Error("External media count does not match the manifest.");
    const originals = new Map();
    for (const item of data.attachments) {
      signal?.throwIfAborted();
      const { id, size, mimeType, sha256 } = item;
      progress(`Verifying original ${originals.size + 1} of ${data.attachments.length}…`);
      if (!references.has(id) || originals.has(id) || !Number.isSafeInteger(size) || size <= 0 ||
          size > file.size - offset || (references.get(id) && size !== Number(references.get(id)))) {
        throw new Error("The backup contains a duplicate, unexpected or incomplete attachment.");
      }
      const blob = file.slice(offset, offset + size, mimeType);
      if (await NotebookMedia.digest(blob) !== sha256) throw new Error(`Original ${originals.size + 1} failed its checksum.`);
      originals.set(id, blob);
      offset += size;
    }
    if (offset !== file.size || originals.size !== references.size) throw new Error("The backup has missing originals or unexpected bytes.");
    return { data, originals };
  }

  async function checkRestore() {
    requireEditorLease();
    if (!await waitForLocalSaves()) throw new Error("Retry the failed local save before importing.");
    await refreshPendingDrafts();
    if (pendingDrafts.length || hasPendingConfig() || recordSaveQueues.size || surgeryUploadOperations.size ||
        driveState.connecting || driveState.syncing || driveState.readingWorkspace || antibodyEditor?.dirty) {
      throw new Error("Finish saving or recovering pending drafts, settings and uploads before importing a backup.");
    }
  }

  async function restore(file, full = false, progress = () => {}, signal) {
    requireEditorLease();
    if (!file) return false;
    try {
      await checkRestore();
      const { data, originals } = full ? await readArchive(file, progress, signal)
        : { data: JSON.parse(await file.text()), originals: new Map() };
      const records = data.records || data.experiments;
      if (!Array.isArray(records) || records.some(record => !record || typeof record !== "object" || Array.isArray(record))) {
        throw new Error("Backup file does not contain valid notebook records.");
      }
      if (!full && data.format === "znotebook-full") throw new Error("Use Restore full to include original attachments.");
      const imported = normalizeBackupTaxonomy(data.taxonomy);
      const normalized = normalizeBackupRecords(records, imported.sections);
      const ids = new Set(normalized.map(record => record.id));
      if (ids.size !== records.length) throw new Error("Duplicate record IDs. No records were replaced.");
      const { references, external, missing } = inspect(normalized);
      if (full && (missing || external !== (data.externalMediaCount ?? 0) || references.size !== originals.size || [...references.keys()].some(id => !originals.has(id)))) {
        throw new Error("Some attachments would be lost during import. No records were replaced.");
      }
      const warning = full ? `${originals.size} verified originals will be available offline.${external ? ` ${external} external media link(s) require internet access and were not archived.` : ""}`
        : references.size || external || missing ? `This JSON references ${references.size} Drive files, ${external} external media items and ${missing} temporary or missing files. Missing files will not be available offline.` : "";
      signal?.throwIfAborted();
      if (!window.confirm(`Replace this browser’s records and attachments with ${records.length} records in local-only mode? Drive will stay unchanged. ${warning}`)) return false;
      await checkRestore();
      signal?.throwIfAborted();
      const oldMode = localStorage.getItem(localKey);
      const oldTaxonomy = localStorage.getItem(TAXONOMY_KEY);
      // Mark local-only before committing the new database. In the event of
      // interruption, a reload must never auto-connect over a restored archive.
      try {
        localStorage.setItem(localKey, "true");
        localStorage.setItem(TAXONOMY_KEY, JSON.stringify(imported));
        await replaceAllExperiments(normalized, originals);
      } catch (error) {
        for (const [key, value] of [[localKey, oldMode], [TAXONOMY_KEY, oldTaxonomy]]) {
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        }
        throw error;
      }
      rememberBackendCredential("");
      importedLocalOnly = true;
      resetDriveState("Restored locally");
      taxonomy = loadTaxonomy();
      await loadExperiments();
      await route();
      return true;
    } catch (error) {
      if (error.name !== "AbortError") window.alert(`Could not import backup. ${error.message}`);
      return false;
    }
  }

  function openDialog() {
    const dialog = document.createElement("div");
    dialog.className = "dialog-backdrop";
    dialog.innerHTML = `<div class="panel dialog" role="dialog" aria-modal="true" aria-labelledby="backup-title">
      <h2 id="backup-title">Backup</h2>
      <p class="dialog-copy">A full backup (.znb) includes the records on this device and original attachments. Sync first for other people’s latest changes. Keep this unencrypted file private.</p>
      <div class="backup-actions">
        <button class="btn primary" type="button" data-action="export-full-backup">${ICONS.download} Full backup</button>
        <button class="btn" type="button" data-action="restore-full-backup">${ICONS.upload} Restore full</button>
      </div>
      <p class="dialog-copy">JSON includes links to Drive files. Both restore options replace local data only.</p>
      <div class="backup-actions">
        <button class="btn" type="button" data-action="export-backup">${ICONS.download} Export JSON</button>
        <button class="btn" type="button" data-action="choose-import">${ICONS.upload} Import JSON</button>
      </div>
      <input class="hidden" type="file" accept="application/json,.json" data-backup-import />
      <input class="hidden" type="file" accept=".znb" data-full-backup-import />
      <p class="dialog-copy" role="status" aria-live="polite" data-backup-progress></p>
      <div class="dialog-actions"><button class="btn ghost" type="button" data-dialog-close>Close</button></div>
    </div>`;
    document.body.appendChild(dialog);
    const controller = new AbortController();
    wireDialogClose(dialog, () => controller.abort());
    const progress = value => { dialog.querySelector("[data-backup-progress]").textContent = value; };
    const action = name => dialog.querySelector(`[data-action="${name}"]`);
    const run = async operation => {
      const buttons = dialog.querySelectorAll(".backup-actions button");
      buttons.forEach(button => { button.disabled = true; });
      try {
        await operation();
      } catch (error) {
        progress(error.name === "AbortError" ? "Backup cancelled." : `Backup stopped. ${error.message}`);
      } finally {
        buttons.forEach(button => { button.disabled = false; });
        updateEditorLeaseUi();
      }
    };
    action("export-backup").addEventListener("click", () => run(exportJson));
    action("export-full-backup").addEventListener("click", () => run(async () => {
      progress("Preparing records…");
      const data = await snapshot();
      const archive = await createArchive(data, progress, controller.signal);
      const { external } = inspect(data.records);
      download(archive, `znotebook-full-backup-${today()}${external ? "-external-links" : ""}.znb`);
      progress(`Download started. ${external ? `${external} external media link(s) included without their bytes. ` : ""}Keep the file in a private location.`);
    }));
    for (const full of [false, true]) {
      const input = dialog.querySelector(full ? "[data-full-backup-import]" : "[data-backup-import]");
      action(full ? "restore-full-backup" : "choose-import").addEventListener("click", () => input.click());
      input.addEventListener("change", () => run(async () => {
        progress("Checking backup…");
        if (await restore(input.files[0], full, progress, controller.signal)) dialog.remove();
        else progress("Restore cancelled or unsuccessful.");
        input.value = "";
      }));
    }
    updateEditorLeaseUi();
    action("export-full-backup").focus();
  }

  return { openDialog, createArchive, readArchive, restore, restoredAsset, exportJson };
})();
