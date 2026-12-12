// Attachment transport is separate from record persistence. Never place a
// short-lived preview URL or thumbnail into a saved record.
globalThis.NotebookMedia = (() => {
  "use strict";
  const fields = ["surgeryPhotos", "terminationPhotos", "histologySlides"];
  const maximumLoads = 4;
  const thumbnails = new Map();
  const uploaded = new Map();
  const cursors = new WeakMap();
  let thumbnailBytes = 0;
  let current = null;
  let photoDialog = null;

  function clearView(reset = false) {
    photoDialog?.close();
    current?.observer?.disconnect();
    current?.controller.abort();
    current = null;
    if (reset) {
      thumbnails.clear();
      thumbnailBytes = 0;
      uploaded.clear();
    }
  }

  function rememberThumbnail(id, blob) {
    if (blob.size > 512 * 1024 || thumbnails.has(id)) return;
    thumbnails.set(id, blob);
    thumbnailBytes += blob.size;
    while (thumbnails.size > 64 || thumbnailBytes > 8 * 1024 * 1024) {
      const key = thumbnails.keys().next().value;
      thumbnailBytes -= thumbnails.get(key).size;
      thumbnails.delete(key);
    }
  }

  function newView() {
    return { controller: new AbortController(), jobs: new Map(), running: 0, queue: [], observer: null };
  }

  // Shared across duplicate elements, including requests that have not started.
  function enqueue(view, load) {
    return new Promise((resolve, reject) => {
      const run = async () => {
        view.running++;
        try {
          view.controller.signal.throwIfAborted();
          resolve(await load(view.controller.signal));
        } catch (error) {
          reject(error);
        } finally {
          view.running--;
          view.queue.shift()?.();
        }
      };
      if (view.running < maximumLoads) run();
      else view.queue.push(run);
    });
  }

  async function attachment(id, { preview = false, signal, fresh = false } = {}) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Invalid attachment reference.");
    if (importedLocalOnly) return NotebookBackup.restoredAsset(id);
    if (!driveState.connected) throw new Error("Connect Drive to read the original attachment.");
    const session = driveState;
    const credential = session.accessToken;
    const useThumbnail = preview && session.assetThumbnails;
    if (useThumbnail && thumbnails.has(id)) return thumbnails.get(id);
    const result = await backendFetch(`/assets/${encodeURIComponent(id)}${useThumbnail ? "/thumbnail" : ""}`,
      { signal, cache: fresh ? "no-store" : "default" });
    if (!result.ok) throw await backendError(result);
    const blob = await result.blob();
    signal?.throwIfAborted();
    if (driveState !== session || session.accessToken !== credential || !session.connected) {
      throw new DOMException("The storage session changed.", "AbortError");
    }
    if (!blob.size || /^text\/html\b/i.test(blob.type)) throw new Error("No valid attachment bytes returned.");
    if (useThumbnail) rememberThumbnail(id, blob);
    return blob;
  }

  function objectUrl(blob) {
    const url = URL.createObjectURL(blob);
    driveState.assetObjectUrls.push(url);
    return url;
  }

  function url(id, preview = false) {
    const view = current ||= newView();
    const key = (preview ? "preview:" : "original:") + id;
    if (!view.jobs.has(key)) {
      const job = enqueue(view, async signal => {
        const blob = await attachment(id, { preview, signal });
        signal.throwIfAborted();
        return objectUrl(blob);
      });
      view.jobs.set(key, job);
      job.catch(() => view.jobs.delete(key));
    }
    return view.jobs.get(key);
  }

  function setSource(element, source) {
    element.setAttribute("src", source);
    if (element.tagName === "SOURCE") element.parentElement?.load?.();
  }

  // Keep the original source in the stored record. An imported notebook must
  // not contact a remote image host simply because a page or report is opened.
  function displayHtml(html) {
    if (!importedLocalOnly || !/https?:\/\//i.test(html)) return html;
    const template = document.createElement("template");
    template.innerHTML = html;
    for (const node of template.content.querySelectorAll("img[src], video[src], source[src]")) {
      const src = node.getAttribute("src").trim();
      if (!/^https?:\/\//i.test(src)) continue;
      const original = node.closest("video") || node;
      const link = document.createElement("a");
      link.dataset.originalMedia = original.outerHTML;
      link.href = src;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.contentEditable = "false";
      link.textContent = node.tagName === "IMG" ? "Open external image" : "Open external video";
      original.replaceWith(link);
    }
    return template.innerHTML;
  }

  // This runs immediately before normal sanitization. Restore only a single
  // media node and never trust pasted HTML hidden in a placeholder attribute.
  function restoreSources(html) {
    if (!importedLocalOnly || !html.includes("data-original-media")) return html;
    const template = document.createElement("template");
    template.innerHTML = html;
    for (const link of template.content.querySelectorAll("a[data-original-media]")) {
      const source = document.createElement("template");
      source.innerHTML = sanitizeHtml(link.dataset.originalMedia);
      const element = source.content.firstElementChild;
      if (element?.matches("img, video, source")) link.replaceWith(element);
    }
    return template.innerHTML;
  }

  async function hydrate(root) {
    if (!root || (!driveState.connected && !importedLocalOnly)) return;
    const view = current ||= newView();
    const show = async element => {
      if (!element.isConnected || view !== current) return;
      const id = element.dataset.driveFileId;
      try {
        const source = await url(id, element.matches(".surgery-thumbnail-image, .surgery-photo-image"));
        if (view === current && element.isConnected && element.dataset.driveFileId === id) setSource(element, source);
      } catch (error) {
        if (view !== current || error.name === "AbortError") return;
        element.title = "Attachment unavailable. Check the connection or restore a full backup.";
        console.warn("Attachment unavailable", error.message);
      }
    };
    const jobs = [];
    for (const element of root.querySelectorAll("[data-drive-file-id]")) {
      if (element.matches(".surgery-thumbnail-image") && typeof IntersectionObserver === "function") {
        view.observer ||= new IntersectionObserver(entries => {
          for (const entry of entries) if (entry.isIntersecting && view === current) {
            view.observer.unobserve(entry.target);
            show(entry.target);
          }
        }, { rootMargin: "240px" });
        view.observer.observe(element);
      } else jobs.push(show(element));
    }
    await Promise.all(jobs);
  }

  function bindLightbox(root) {
    for (const button of root.querySelectorAll("[data-view-surgery-photo]")) {
      button.addEventListener("click", async () => {
        const image = button.querySelector("img");
        const dialog = document.createElement("dialog");
        dialog.className = "photo-lightbox-backdrop";
        dialog.setAttribute("aria-label", image.alt || "Surgery photo");
        dialog.innerHTML = `<div class="photo-lightbox">
          <button class="icon-btn photo-lightbox-close" type="button" title="Close" aria-label="Close" data-dialog-close>${ICONS.close}</button>
          <div class="photo-lightbox-scroll" tabindex="0" autofocus role="region" aria-label="Photo">
            <img alt="Loading original photo…" />
          </div>
        </div>`;
        dialog.querySelector("[data-dialog-close]").addEventListener("click", () => dialog.close());
        dialog.addEventListener("click", event => {
          if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener("close", () => {
          if (photoDialog === dialog) photoDialog = null;
          dialog.remove();
        }, { once: true });
        document.body.appendChild(dialog);
        photoDialog = dialog;
        dialog.showModal();
        try {
          const source = image.dataset.driveFileId ? await url(image.dataset.driveFileId) : image.src;
          if (dialog.open && image.isConnected) {
            const original = dialog.querySelector("img");
            original.alt = image.alt || "Surgery photo";
            original.src = source;
          } else dialog.close();
        } catch (error) {
          if (dialog.open && error.name !== "AbortError") window.alert(error.message);
          dialog.close();
        }
      });
    }
  }

  async function print(section) {
    syncActiveExperimentFromDetail();
    const report = window.open("", "_blank");
    if (!report) return window.alert("Please allow pop-ups to export this report.");
    const view = newView();
    const urls = [];
    report.addEventListener("pagehide", () => {
      view.controller.abort();
      urls.forEach(source => URL.revokeObjectURL(source));
    }, { once: true });
    const doc = report.document;
    doc.open();
    doc.write(reportHtml(section, activeExperiment));
    doc.close();
    try {
      for (const element of doc.querySelectorAll("[data-drive-file-id]")) {
        const id = element.dataset.driveFileId;
        if (!view.jobs.has(id)) view.jobs.set(id, enqueue(view, async signal => {
          const blob = await attachment(id, { signal });
          signal.throwIfAborted();
          const source = report.URL.createObjectURL(blob);
          urls.push(source);
          return source;
        }));
      }
      await Promise.all([...doc.querySelectorAll("[data-drive-file-id]")].map(async element => {
        setSource(element, await view.jobs.get(element.dataset.driveFileId));
      }));
      await Promise.all(Array.from(doc.images, image => image.decode()));
    } catch (error) {
      if (report.closed || !report.confirm("Some original attachments could not be loaded. Print an incomplete report?")) return;
    }
    if (!report.closed) {
      report.focus();
      report.print();
    }
  }

  function capture(input) {
    const editor = app.querySelector("[data-editor]");
    const selection = window.getSelection();
    const range = selection.rangeCount && selection.getRangeAt(0);
    if (range && editor.contains(range.commonAncestorContainer)) {
      cursors.set(input, { editor, record: activeExperiment, range: range.cloneRange() });
    } else {
      const end = document.createRange();
      end.selectNodeContents(editor);
      end.collapse(false);
      cursors.set(input, { editor, record: activeExperiment, range: end });
    }
  }

  async function insert(input) {
    const file = input.files?.[0];
    if (!file || !input.isConnected || !canEditNotebook()) return;
    if (!cursors.has(input)) capture(input);
    const { editor, record, range } = cursors.get(input);
    cursors.delete(input);
    input.value = "";
    const session = driveState;
    const valid = () => editor.isConnected && activeExperiment === record && editor.contains(range.commonAncestorContainer);
    if (!valid()) return;
    try {
      await trackSurgeryUpload(async () => {
        let uploaded;
        if (session.connected && !importedLocalOnly) {
          setSaveState("Uploading media…");
          try {
            uploaded = await driveUploadAsset(record.id, file);
            if (!uploaded?.id) throw new Error("Storage did not confirm the uploaded file.");
          } catch (error) {
            if (session !== driveState) throw error;
            handleDriveError(error, { notify: false });
          }
        }
        const source = uploaded?.id ? objectUrl(file) : await fileToDataUrl(file);
        if (!valid() || session !== driveState || !canEditNotebook()) {
          throw new Error("The original editor closed. Reopen that record and attach the file again.");
        }
        const video = input.dataset.mediaInput === "video";
        const node = document.createElement(video ? "video" : "img");
        node.src = source;
        node.setAttribute(video ? "title" : "alt", file.name || "media");
        if (video) node.controls = true;
        if (uploaded?.id) {
          node.dataset.driveFileId = uploaded.id;
          node.dataset.driveMime = file.type || uploaded.mimeType || "";
        }
        // The editor is inert while the navigation guard is active. Use the
        // captured range, never the live selection or the current route.
        range.deleteContents();
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        record.content = editor.innerHTML;
        scheduleSave();
      });
      if (valid()) {
        editor.focus();
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch (error) {
      window.alert(`Could not attach the file. ${error.message}`);
    }
  }

  async function digest(blob) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function dataFile(source, name) {
    // Only a data: URL is decoded here. No external URL is read or forwarded.
    const type = /^data:((?:image|video)\/[\w.+-]+|application\/(?:pdf|octet-stream))[;,]/i.exec(source)?.[1];
    if (!type) throw new Error("Unsupported embedded attachment. Insert the original file again.");
    const blob = await (await fetch(source)).blob();
    if (!blob.size) throw new Error("An embedded attachment is empty.");
    return new File([blob], name || `embedded.${type.split("/")[1]}`, { type });
  }

  // The caller supplies authenticated storage. A failed conversion leaves the
  // original IndexedDB draft untouched, including the original embedded bytes.
  async function extractEmbedded(record, upload) {
    const result = { ...record };
    const converted = new Map();
    const convert = async (source, name) => {
      if (!converted.has(source)) {
        const file = await dataFile(source, name);
        const asset = await upload(record.id, file);
        if (!asset?.id) throw new Error("Attachment storage returned no file ID.");
        converted.set(source, { id: asset.id, mimeType: file.type });
      }
      return converted.get(source);
    };
    if (typeof record.content === "string" && /(?:data|blob):/i.test(record.content)) {
      const template = document.createElement("template");
      template.innerHTML = record.content;
      for (const node of template.content.querySelectorAll("img[src], video[src], source[src]")) {
        const src = node.getAttribute("src").trim();
        if (/^blob:/i.test(src)) {
          if (!node.dataset.driveFileId) throw new Error("A temporary image or video needs to be attached from its original file.");
          node.src = `drive-asset:${node.dataset.driveFileId}`;
          continue;
        }
        if (!/^data:/i.test(src)) continue;
        const asset = await convert(src, node.getAttribute("alt") || node.getAttribute("title"));
        node.dataset.driveFileId = asset.id;
        node.dataset.driveMime = asset.mimeType;
        node.src = `drive-asset:${asset.id}`;
      }
      result.content = template.innerHTML;
    }
    for (const field of fields) {
      if (!Array.isArray(record[field]) || !record[field].some(item => item?.dataUrl)) continue;
      result[field] = [];
      for (const item of record[field]) {
        if (!item?.dataUrl) { result[field].push(item); continue; }
        const asset = await convert(item.dataUrl, item.name);
        result[field].push({ ...item, driveFileId: asset.id, dataUrl: "" });
      }
    }
    return { record: result, converted };
  }

  async function prepareDraft(draft, session, credential) {
    const original = draft.record;
    if (!/(?:data|blob):/i.test(original.content || "") &&
        !fields.some(field => original[field]?.some?.(item => item?.dataUrl))) return true;
    const check = () => {
      if (driveState !== session || !session.connected || session.accessToken !== credential || importedLocalOnly) {
        throw new DOMException("The storage session changed.", "AbortError");
      }
    };
    const { record, converted } = await extractEmbedded(original, async (id, file) => {
      const key = `${id}:${await digest(file)}`;
      check();
      if (uploaded.has(key)) return uploaded.get(key);
      const asset = await driveUploadAsset(id, file);
      check();
      if (asset?.id) uploaded.set(key, asset);
      if (uploaded.size > 64) uploaded.delete(uploaded.keys().next().value);
      return asset;
    });
    if (!converted.size && record.content === original.content) return true;
    check();
    const updated = await NotebookPersistence.externalizeDraft(db, { key: draft.key, revision: draft.revision, record });
    if (!updated) return false; // More typing arrived. Reuse uploads for the new revision.
    if (latestLocalRevisions.has(record.id) && latestLocalRevisions.get(record.id) !== draft.revision) return false;
    cacheSavedRecord(record);
    if (activeExperiment?.id === record.id && activeExperiment.content === original.content) {
      activeExperiment.content = record.content;
      for (const node of app.querySelectorAll("[data-editor] :is(img, video, source)[src]")) {
        const asset = converted.get(node.getAttribute("src").trim());
        if (!asset) continue;
        node.dataset.driveFileId = asset.id;
        node.dataset.driveMime = asset.mimeType;
      }
    }
    if (activeSurgery?.id === record.id) {
      for (const field of fields) for (const item of activeSurgery[field] || []) {
        const asset = converted.get(item.dataUrl);
        if (asset) Object.assign(item, { driveFileId: asset.id, dataUrl: "" });
      }
    }
    return true;
  }

  return { attachment, url, clearView, hydrate, print, bindLightbox, capture, insert, displayHtml, restoreSources,
    digest, fields, extractEmbedded, prepareDraft };
})();
