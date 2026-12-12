// Shared settings have their own revision and recovery queue. Persist both the
// intended settings and the last request so a lost acknowledgement is safe.
const NotebookSync = (() => {
  let running = null;
  const key = () => "znotebook-settings-v1:" + driveSettings.backendUrl;
  function stored() {
    const raw = localStorage.getItem(key());
    if (!raw) return {};
    try {
      const state = JSON.parse(raw);
      if (!state || typeof state !== "object" || Array.isArray(state) ||
          (state.pending && (!state.pending.value || !state.pending.id))) throw new Error();
      return state;
    } catch {
      // Never discard a damaged pending write or treat it as a known baseline.
      return { damaged: true, raw };
    }
  }
  function read() {
    if (importedLocalOnly || !driveSettings.backendUrl) return {};
    return stored();
  }
  function write(state) {
    if (state.damaged) throw new Error("Preserve the damaged settings before making more changes.");
    localStorage.setItem(key(), JSON.stringify(state));
  }
  function stage(value) {
    if (importedLocalOnly || !driveSettings.backendUrl) return;
    const state = read();
    state.pending = { value, id: uid() };
    write(state);
  }
  const pending = () => Boolean(read().pending);
  const eligible = () => {
    const state = read();
    return !!state.pending && !state.review && Boolean(state.base);
  };
  function reconcile(workspace, remote) {
    // Restore from the dedicated queue even when reconnecting after a local
    // archive import. The imported notebook itself must never be uploaded.
    const state = stored();
    if (state.damaged) {
      localStorage.setItem(key() + ":recovery:" + uid(), state.raw);
      write({ base: workspace.configWriteProtocol === 1 ? workspace.configRevision : null, value: remote });
      window.alert("A damaged settings copy was preserved on this device. Shared settings were reloaded from Drive.");
      return remote;
    }
    const revision = workspace.configWriteProtocol === 1 ? workspace.configRevision : null;
    if (state.pending && NotebookPersistence.recordsEqual(remote, state.pending.value)) {
      delete state.pending;
    }
    if (!state.pending) {
      write({ base: revision, value: remote });
      return remote;
    }
    if (revision && state.attempt && NotebookPersistence.recordsEqual(remote, state.attempt.value)) {
      state.base = revision;
      delete state.attempt;
    }
    if (revision && state.base === revision) {
      delete state.review;
      delete state.remote;
    } else {
      state.review = true;
      state.remote = remote;
    }
    write(state);
    return state.pending.value;
  }
  async function flush() {
    requireEditorLease();
    if (running) return running;
    if (!driveState.connected || driveState.connecting || driveState.readingWorkspace || !eligible()) return;
    const session = driveState;
    const credential = session.accessToken;
    const url = driveSettings.backendUrl;
    const current = () => session === driveState && session.accessToken === credential && driveSettings.backendUrl === url && !importedLocalOnly;
    running = withWorkspaceLock(url, async () => {
      while (current() && canEditNotebook() && eligible()) {
        const state = read();
        state.attempt = state.pending;
        write(state);
        try {
          const result = await backendConnectionRequest("/config", {
            method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + credential },
            body: JSON.stringify({ taxonomy: state.attempt.value, baseRevision: state.base })
          });
          if (!current()) return;
          if (!result?.revision) throw new Error("The server did not confirm the shared settings revision.");
          const latest = read();
          if (latest.pending?.id === state.attempt.id) delete latest.pending;
          latest.value = state.attempt.value;
          delete latest.attempt;
          latest.base = result.revision;
          write(latest);
        } catch (error) {
          if (!current()) return;
          if (error.status === 409) {
            const latest = read();
            latest.review = true;
            write(latest);
            automaticSync.reconcile = true;
          } else handleDriveError(error, { notify: false });
          return;
        }
      }
    }).finally(() => { running = null; show(); scheduleAutomaticSync(); });
    return running;
  }
  function show() {
    const element = document.querySelector("[data-config-feedback]");
    if (!element) return;
    const state = read();
    element.classList.toggle("is-active", !!state.pending);
    element.classList.toggle("has-error", !!state.review);
    if (!state.pending) { element.replaceChildren(); return; }
    const conflict = state.review || !state.base;
    const message = conflict ? "Your section and field changes are preserved locally. Sync to compare with Drive." :
      "Section and field changes saved on this device. Waiting for Drive.";
    element.innerHTML = '<div class="connection-copy"><strong>' + message + '</strong></div>' +
      '<button class="btn ghost" data-config-download>Download settings</button>' +
      (conflict && state.remote && canEditNotebook() ? '<button class="btn ghost" data-config-review>Review settings</button>' : "");
    const download = (snapshot) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }));
      a.download = "znotebook-settings-recovery-" + today() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    element.querySelector("[data-config-download]").onclick = () => download(read());
    element.querySelector("[data-config-review]")?.addEventListener("click", () => {
      const dialog = document.createElement("div");
      dialog.className = "dialog-backdrop";
      dialog.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Review shared settings" class="panel dialog">
        <h2>Review shared settings</h2>
        <p class="dialog-copy">Drive has a different version. You can keep editing your local copy, or download both versions and use the shared one. Reapply any local changes you need after syncing.</p>
        <label>Your local settings<textarea readonly class="textarea" rows="6">${escapeHtml(JSON.stringify(state.pending.value,null,2))}</textarea></label>
        <label>Shared settings<textarea readonly class="textarea" rows="6">${escapeHtml(JSON.stringify(state.remote,null,2))}</textarea></label>
        <div class="dialog-actions"><button class="btn ghost" data-dialog-close>Keep local draft</button>
        <button class="btn primary" data-use-drive>Download both and use Drive</button></div></div>`;
      document.body.appendChild(dialog);
      wireDialogClose(dialog);
      dialog.querySelector("[data-use-drive]").onclick = async () => {
        requireEditorLease();
        if (!driveState.connected || driveState.syncing || !NotebookPersistence.recordsEqual(read(), state)) {
          dialog.remove();
          return window.alert("Sync and review the latest versions first.");
        }
        // Retain a second recovery copy even if the browser blocks the download.
        localStorage.setItem(key() + ":recovery:" + state.pending.id, JSON.stringify(state));
        download(state);
        localStorage.setItem(TAXONOMY_KEY, JSON.stringify(state.remote));
        write({});
        taxonomy = state.remote;
        NotebookIndex.reset();
        dialog.remove();
        await syncDriveNow();
        await route();
      };
    });
  }

  async function fetchSnapshot(options) {
    if (db && !importedLocalOnly && typeof NotebookPersistence !== "undefined") {
      const url = driveSettings.backendUrl;
      const previousMeta = await NotebookPersistence.getSyncManifest(db, url);
      if (previousMeta) {
        const manifest = Object.fromEntries(Object.entries(previousMeta).map(([id, m]) =>
          [id, { fileId: m.fileId, version: m.version, revision: m.revision }]));
        for (const draft of await NotebookPersistence.getDrafts(db, url)) {
          // Force readback even on a cache hit to reconcile lost responses.
          Object.defineProperty(manifest, draft.recordId, { value: null, configurable: true, enumerable: true });
        }
        try {
          const response = await backendConnectionRequest("/workspace/changes", {
            ...options, method: "POST", headers: { ...options.headers, "Content-Type": "application/json" },
            body: JSON.stringify({ recordMeta: manifest })
          });
          if (response?.incremental === true && response.syncProtocol === 1 && Array.isArray(response.removedRecordIds) &&
              response.recordMeta && Array.isArray(response.records)) return { ...response, previousMeta };
        } catch (error) {
          if (![404, 405, 413].includes(error.status)) throw error;
        }
      }
    }
    return backendConnectionRequest("/workspace", options);
  }
  return { stage, pending, eligible, reconcile, flush, show, fetchSnapshot,
    pendingValue: () => { const state = read(); return state.pending?.value || state.value; } };
})();

function hasPendingConfig() {
  return NotebookSync.pending();
}
