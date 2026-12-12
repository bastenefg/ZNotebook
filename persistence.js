(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotebookPersistence = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const RECORDS = "experiments";
  const DRAFTS = "pendingWrites";
  const META = "workspaceMeta";

  function requireString(value, name, allowEmpty = false) {
    if (typeof value !== "string" || (!allowEmpty && !value.trim())) {
      throw new TypeError(`${name} must be a ${allowEmpty ? "" : "non-empty "}string.`);
    }
  }

  // Records travel as JSON to the backend. Capture that same immutable payload
  // before opening a transaction, including when callers keep editing the form.
  function copyJson(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function validateRecord(record) {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new TypeError("A record must be an object.");
    }
    requireString(record.id, "record.id");
  }

  function validateDraft(draft, allowUnknownBase = false) {
    if (!draft || typeof draft !== "object") throw new TypeError("A draft is required.");
    validateRecord(draft.record);
    requireString(draft.backendUrl, "backendUrl");
    requireString(draft.revision, "revision");
    if (!allowUnknownBase || draft.baseModifiedTime !== undefined) {
      requireString(draft.baseModifiedTime, "baseModifiedTime", true);
    }
    if (draft.baseRevision !== undefined) requireString(draft.baseRevision, "baseRevision", true);
    if (draft.recordId !== draft.record.id || draft.key !== `${draft.backendUrl}\n${draft.recordId}`) {
      throw new TypeError("The draft key, recordId and record.id must agree.");
    }
    if (draft.needsReview !== undefined && typeof draft.needsReview !== "boolean") {
      throw new TypeError("needsReview must be a boolean.");
    }
    if (draft.reason !== undefined) requireString(draft.reason, "reason", true);
  }

  function equalJson(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
    if (Array.isArray(left) !== Array.isArray(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every((key) => (
      Object.prototype.hasOwnProperty.call(right, key) && equalJson(left[key], right[key])
    ));
  }

  function recordsEqual(left, right) {
    return equalJson(copyJson(left), copyJson(right));
  }

  // Resolve only after commit, never after a request's success event. In
  // particular, a later quota error must roll back BOTH the record and its draft.
  function transaction(db, stores, mode, work) {
    return new Promise((resolve, reject) => {
      const tx = mode === "readwrite"
        ? db.transaction(stores, mode, { durability: "strict" })
        : db.transaction(stores, mode);
      let result;
      let failure;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || tx.error || new Error("Local storage transaction was aborted."));
      tx.onerror = (event) => { failure = failure || event.target.error || tx.error; };
      const fail = (error) => {
        failure = error;
        try { tx.abort(); } catch (_) { reject(error); }
      };
      const guard = (callback) => (event) => {
        try { callback(event); } catch (error) { fail(error); }
      };
      try {
        work(tx, (value) => { result = value; }, guard);
      } catch (error) {
        fail(error);
      }
    });
  }

  async function stageDraft(db, draft) {
    validateDraft(draft, true);
    const captured = copyJson(draft);
    validateDraft(captured, true);
    return transaction(db, [RECORDS, DRAFTS, META], "readwrite", (tx, done, guard) => {
      const drafts = tx.objectStore(DRAFTS);
      const request = drafts.get(captured.key);
      const save = () => {
        validateDraft(captured);
        tx.objectStore(RECORDS).put(captured.record);
        drafts.put(captured);
        done(captured);
      };
      request.onsuccess = guard(() => {
        const previous = request.result;
        if (previous) {
          validateDraft(previous);
          captured.baseModifiedTime = previous.baseModifiedTime;
          if (previous.baseRevision === undefined) delete captured.baseRevision;
          else captured.baseRevision = previous.baseRevision;
          if (previous.attempt) captured.attempt = previous.attempt;
          if (previous.needsReview) {
            captured.needsReview = true;
            captured.reason = previous.reason || captured.reason || "This draft needs review before it can be saved.";
          }
          save();
        } else {
          const hadKnownTime = captured.baseModifiedTime !== undefined;
          const inferStoredBaseline = captured.baseModifiedTime === undefined && captured.baseRevision === undefined;
          const metaRequest = tx.objectStore(META).get(captured.backendUrl);
          metaRequest.onsuccess = guard(() => {
            const metadata = metaRequest.result?.recordMeta?.[captured.recordId];
            // An acknowledgement can commit between a keystroke capturing its
            // baseline and this transaction. Follow only our own confirmed save
            // from that exact baseline, never an arbitrary newer snapshot.
            if (typeof captured.baseRevision === "string" &&
                metadata?.acknowledgedBaseRevision === captured.baseRevision &&
                metadata?.acknowledgedBaseModifiedTime === captured.baseModifiedTime &&
                typeof metadata.revision === "string") {
              captured.baseRevision = metadata.revision;
              captured.baseModifiedTime = metadata.modifiedTime || "";
            }
            if (!hadKnownTime) captured.baseModifiedTime = metadata?.modifiedTime || "";
            // Adopt only a complete persisted baseline when neither part was
            // supplied. Equal timestamps do not prove equal Drive revisions.
            if (inferStoredBaseline && typeof metadata?.revision === "string") {
              captured.baseRevision = metadata.revision;
            }
            const localRequest = tx.objectStore(RECORDS).get(captured.recordId);
            localRequest.onsuccess = guard(() => {
              if (!localRequest.result && !captured.baseModifiedTime && !metadata?.modifiedTime
                && metadata?.revision === undefined && captured.baseRevision === undefined) {
                // An empty token explicitly means create-only. Infer it only
                // for a genuinely new ID, never for an unversioned local cache.
                captured.baseRevision = "";
              }
              if (!hadKnownTime && localRequest.result && !captured.baseModifiedTime) {
                captured.needsReview = true;
                captured.reason = "This device has no saved Drive version for this record. Review it after reconnecting.";
              }
              save();
            });
          });
        }
      });
    });
  }

  async function getDrafts(db, backendUrl) {
    requireString(backendUrl, "backendUrl");
    return transaction(db, [DRAFTS], "readonly", (tx, done, guard) => {
      const request = tx.objectStore(DRAFTS).getAll();
      request.onsuccess = guard(() => done(request.result.filter((draft) => draft.backendUrl === backendUrl)));
    });
  }

  function getDraft(db, key) {
    requireString(key, "key");
    return transaction(db, [DRAFTS], "readonly", (tx, done, guard) => {
      const request = tx.objectStore(DRAFTS).get(key);
      request.onsuccess = guard(() => done(request.result || null));
    });
  }

  // Replace inline bytes only after their attachment upload succeeds. A later
  // keystroke wins, including one committed while media was being transferred.
  function externalizeDraft(db, { key, revision, record }) {
    validateRecord(record);
    const captured = copyJson(record);
    return transaction(db, [DRAFTS, RECORDS], "readwrite", (tx, done, guard) => {
      const store = tx.objectStore(DRAFTS);
      const request = store.get(key);
      request.onsuccess = guard(() => {
        const draft = request.result;
        if (!draft || draft.revision !== revision || draft.needsReview) return done(null);
        draft.record = captured;
        validateDraft(draft);
        store.put(draft);
        tx.objectStore(RECORDS).put(captured);
        done(draft);
      });
    });
  }

  async function markDraftAttempt(db, { key, revision }) {
    requireString(key, "key");
    requireString(revision, "revision");
    return transaction(db, [DRAFTS], "readwrite", (tx, done, guard) => {
      const store = tx.objectStore(DRAFTS);
      const request = store.get(key);
      request.onsuccess = guard(() => {
        const draft = request.result;
        if (!draft || draft.revision !== revision || draft.needsReview) { done(null); return; }
        validateDraft(draft);
        // Commit this before the network request so a closed/suspended phone
        // can recognize its own earlier upload even after further local edits.
        draft.attempt = { record: copyJson(draft.record), revision,
          baseRevision: draft.baseRevision, baseModifiedTime: draft.baseModifiedTime };
        store.put(draft);
        done(draft);
      });
    });
  }

  async function acknowledgeDraft(db, { key, revision, modifiedTime, remoteRevision, fileId, version }) {
    requireString(key, "key");
    requireString(revision, "revision");
    requireString(modifiedTime, "modifiedTime", true);
    if (remoteRevision !== undefined) requireString(remoteRevision, "remoteRevision");
    return transaction(db, [DRAFTS, META], "readwrite", (tx, done, guard) => {
      const store = tx.objectStore(DRAFTS);
      const request = store.get(key);
      request.onsuccess = guard(() => {
        const draft = request.result;
        if (draft) validateDraft(draft);
        const acknowledgedBaseRevision = draft?.baseRevision;
        const acknowledgedBaseModifiedTime = draft?.baseModifiedTime;
        if (!draft) {
          done(null);
        } else if (draft.revision === revision) {
          store.delete(key);
          done(null);
        } else {
          // Saves for a record are serialized by the caller. A successful older
          // revision becomes the baseline for the newer edits still on device.
          if (modifiedTime) draft.baseModifiedTime = modifiedTime;
          if (remoteRevision !== undefined) draft.baseRevision = remoteRevision;
          delete draft.attempt;
          store.put(draft);
          done(draft);
        }
        if (modifiedTime || remoteRevision !== undefined) {
          const separator = key.lastIndexOf("\n");
          const backendUrl = draft?.backendUrl || key.slice(0, separator);
          const recordId = draft?.recordId || key.slice(separator + 1);
          if (separator < 1 || !recordId) throw new TypeError("Invalid draft key.");
          const metadata = tx.objectStore(META);
          const metaRequest = metadata.get(backendUrl);
          metaRequest.onsuccess = guard(() => {
            const recordMeta = metaRequest.result?.recordMeta || {};
            const updatedMeta = { ...(recordMeta[recordId] || {}) };
            if (fileId) updatedMeta.fileId = fileId;
            // Never combine an old cache validator with a new write baseline.
            if (version) updatedMeta.version = String(version);
            else delete updatedMeta.version;
            if (modifiedTime) updatedMeta.modifiedTime = modifiedTime;
            if (remoteRevision !== undefined) updatedMeta.revision = remoteRevision;
            if (typeof acknowledgedBaseRevision === "string" && remoteRevision !== undefined) {
              updatedMeta.acknowledgedBaseRevision = acknowledgedBaseRevision;
              updatedMeta.acknowledgedBaseModifiedTime = acknowledgedBaseModifiedTime;
            } else {
              delete updatedMeta.acknowledgedBaseRevision;
              delete updatedMeta.acknowledgedBaseModifiedTime;
            }
            // Define an own property even for IDs such as '__proto__'.
            Object.defineProperty(recordMeta, recordId, {
              value: updatedMeta,
              configurable: true, enumerable: true, writable: true,
            });
            metadata.put({ ...metaRequest.result, backendUrl, recordMeta });
          });
        }
      });
    });
  }

  async function getWorkspaceMeta(db, backendUrl) {
    requireString(backendUrl, "backendUrl");
    return transaction(db, [META], "readonly", (tx, done, guard) => {
      const request = tx.objectStore(META).get(backendUrl);
      request.onsuccess = guard(() => done(request.result?.recordMeta || {}));
    });
  }

  function getSyncManifest(db, backendUrl) {
    return transaction(db, [META], "readonly", (tx, done, guard) => {
      const request = tx.objectStore(META).get(backendUrl);
      request.onsuccess = guard(() => done(request.result?.syncProtocol === 1 ? request.result.recordMeta : null));
    });
  }

  async function retireDraft(db, { key, revision }) {
    requireString(key, "key");
    requireString(revision, "revision");
    // A recovered copy is not a server acknowledgement for the original. Only
    // retire the copied revision, without adopting a baseline for later typing.
    return transaction(db, [DRAFTS, META, RECORDS], "readwrite", (tx, done, guard) => {
      const store = tx.objectStore(DRAFTS);
      const request = store.get(key);
      request.onsuccess = guard(() => {
        const draft = request.result;
        if (draft) validateDraft(draft);
        if (draft?.revision === revision) {
          store.delete(key);
          // We have a durable recovered copy. The original cache entry still
          // contains the losing draft, so it cannot represent the Drive version.
          const metaStore = tx.objectStore(META);
          const metadata = metaStore.get(draft.backendUrl);
          metadata.onsuccess = guard(() => {
            if (metadata.result?.syncProtocol !== 1) return;
            tx.objectStore(RECORDS).delete(draft.recordId);
            delete metadata.result.recordMeta[draft.recordId];
            metaStore.put(metadata.result);
          });
          done(null);
        } else {
          done(draft || null);
        }
      });
    });
  }

  async function updateDraftReview(db, { key, revision, reason }) {
    requireString(key, "key");
    requireString(revision, "revision");
    requireString(reason, "reason");
    return transaction(db, [DRAFTS], "readwrite", (tx, done, guard) => {
      const store = tx.objectStore(DRAFTS);
      const request = store.get(key);
      request.onsuccess = guard(() => {
        const draft = request.result;
        if (draft && draft.revision === revision) {
          validateDraft(draft);
          draft.needsReview = true;
          draft.reason = reason;
          store.put(draft);
        }
        done(draft || null);
      });
    });
  }

  async function mergeSnapshot(db, { backendUrl, records, recordMeta = {}, syncProtocol, incremental = false, removedRecordIds = [], previousMeta }) {
    requireString(backendUrl, "backendUrl");
    if (!Array.isArray(records)) throw new TypeError("Snapshot records must be an array.");
    if (!recordMeta || typeof recordMeta !== "object" || Array.isArray(recordMeta)) {
      throw new TypeError("Snapshot recordMeta must be an object.");
    }
    const capturedRecords = copyJson(records);
    const capturedMeta = copyJson(recordMeta);
    const removed = new Set(removedRecordIds);
    if (incremental && (syncProtocol !== 1 || !previousMeta || !Array.isArray(removedRecordIds))) {
      throw new Error("Missing incremental sync baseline.");
    }
    const remote = new Map();
    capturedRecords.forEach((record) => {
      validateRecord(record);
      if (remote.has(record.id)) throw new TypeError("Snapshot contains duplicate record IDs.");
      if (incremental && (removed.has(record.id) || !Object.hasOwn(capturedMeta, record.id) || !capturedMeta[record.id]?.revision)) {
        throw new Error("Ambiguous record change. A full sync is needed.");
      }
      remote.set(record.id, record);
    });
    Object.values(capturedMeta).forEach((meta) => {
      if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
        throw new TypeError("Record metadata must be an object.");
      }
      if (meta.modifiedTime !== undefined) requireString(meta.modifiedTime, "modifiedTime", true);
      if (meta.revision !== undefined) requireString(meta.revision, "revision");
      if (meta.legacyRevision !== undefined) requireString(meta.legacyRevision, "legacyRevision");
    });
    if (incremental) {
      if (Object.keys(capturedMeta).some(id => !remote.has(id))) throw new Error("Missing record in sync.");
      for (const id of removed) requireString(id, "removed record ID");
      for (const [id, meta] of Object.entries(previousMeta)) {
        if (!removed.has(id) && !remote.has(id)) {
          Object.defineProperty(capturedMeta, id, { value: copyJson(meta), enumerable: true });
        }
      }
    }

    return transaction(db, [RECORDS, DRAFTS, META], "readwrite", (tx, done, guard) => {
      const draftStore = tx.objectStore(DRAFTS);
      const request = draftStore.getAll();
      request.onsuccess = guard(() => {
        const drafts = [];
        const merged = new Map(remote);
        request.result.filter((draft) => draft.backendUrl === backendUrl).forEach((draft) => {
          validateDraft(draft);
          // An edit staged while an incremental request was in flight has
          // neither a changed nor a removed remote record. Keep it untouched.
          if (incremental && !remote.has(draft.recordId) && !removed.has(draft.recordId)) {
            drafts.push(draft);
            return;
          }
          const saved = remote.get(draft.recordId);
          if (saved && recordsEqual(saved, draft.record)) {
            // Covers a successful server save whose response was lost. We read
            // and delete within the same transaction, so a newer draft is safe.
            const metadata = capturedMeta[draft.recordId];
            if (metadata?.revision && typeof draft.baseRevision === "string") {
              // A keystroke queued behind this transaction may still carry the
              // pre-reconnect baseline, just as at a normal acknowledgement.
              metadata.acknowledgedBaseRevision = draft.baseRevision;
              metadata.acknowledgedBaseModifiedTime = draft.baseModifiedTime;
            }
            draftStore.delete(draft.key);
            return;
          }
          const savedTime = capturedMeta[draft.recordId]?.modifiedTime || "";
          const savedRevision = capturedMeta[draft.recordId]?.revision;
          let reason = "";
          let changed = false;
          if (saved && savedRevision && savedTime && draft.baseModifiedTime === savedTime &&
              typeof draft.baseRevision === "string" && draft.baseRevision.startsWith("d2.") &&
              draft.baseRevision === capturedMeta[draft.recordId]?.legacyRevision) {
            // Upgrade only an exact legacy baseline confirmed by the backend.
            // A version-drifted legacy draft cannot prove its original content.
            const previousRevision = draft.baseRevision;
            draft.baseRevision = savedRevision;
            if (draft.attempt?.baseRevision === previousRevision) draft.attempt.baseRevision = savedRevision;
            delete draft.needsReview;
            delete draft.reason;
            changed = true;
          }
          if (saved && savedRevision && savedTime && draft.attempt &&
              draft.attempt.baseRevision === draft.baseRevision &&
              draft.attempt.baseModifiedTime === draft.baseModifiedTime &&
              recordsEqual(saved, draft.attempt.record)) {
            // The exact bytes submitted by this draft reached Drive, but its
            // acknowledgement was lost. Retain later typing and retry with the
            // observed revision under the normal server precondition.
            draft.baseRevision = savedRevision;
            draft.baseModifiedTime = savedTime;
            delete draft.attempt;
            delete draft.needsReview;
            delete draft.reason;
            changed = true;
          }
          if (saved && (!draft.baseModifiedTime || draft.baseRevision === "")) {
            reason = "A record with this ID already exists on Drive. Review this local draft before saving.";
          } else if ((draft.baseModifiedTime || draft.baseRevision) && (!saved || draft.baseModifiedTime !== savedTime)) {
            reason = saved
              ? "The Drive record changed since this local draft was started. Review both versions before saving."
              : "The Drive record is missing. Review this local draft before saving.";
          } else if (saved && draft.baseRevision !== undefined && draft.baseRevision !== savedRevision) {
            reason = savedRevision === undefined
              ? "The Drive record has no confirmed revision. Review this local draft after reconnecting."
              : "The Drive record changed since this local draft was started. Review both versions before saving.";
          } else if (saved && draft.baseRevision === undefined && !draft.needsReview) {
            // A legacy timestamp cannot distinguish a new revision whose
            // modifiedTime was preserved. Never grant that revision to old edits.
            reason = "This draft has no protected Drive revision. Review it before saving a separate recovered copy.";
          }
          if (reason) {
            draft.needsReview = true;
            draft.reason = reason;
            changed = true;
          }
          if (changed) draftStore.put(draft);
          // Never adopt a newer remote timestamp here: doing so would allow
          // retries to overwrite a concurrent researcher's work silently.
          drafts.push(draft);
          merged.set(draft.recordId, draft.record);
        });
        const appliedRecords = Array.from(merged.values());
        const store = tx.objectStore(RECORDS);
        if (incremental) {
          for (const id of removed) if (!merged.has(id)) store.delete(id);
        } else {
          store.clear();
          // The cache of record bodies is shared across workspace URLs.
          // Other workspaces still need their baselines for pending edits.
          const metaStore = tx.objectStore(META);
          const scan = metaStore.openCursor();
          scan.onsuccess = guard(() => {
            const cursor = scan.result;
            if (!cursor) return;
            if (cursor.key !== backendUrl && cursor.value.syncProtocol) cursor.update({ ...cursor.value, syncProtocol: 0 });
            cursor.continue();
          });
        }
        appliedRecords.forEach((record) => store.put(record));
        tx.objectStore(META).put({ backendUrl, recordMeta: capturedMeta, syncProtocol: syncProtocol === 1 ? 1 : 0 });
        done({ records: appliedRecords, drafts, recordMeta: capturedMeta });
      });
    });
  }

  return { stageDraft, getDraft, getDrafts, externalizeDraft, markDraftAttempt, acknowledgeDraft, retireDraft, updateDraftReview, getWorkspaceMeta, getSyncManifest, mergeSnapshot, recordsEqual };
});
