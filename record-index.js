// The list cache contains immutable snapshots. Edits replace one entry and the
// search text for all other records stays reusable across renders.
const NotebookIndex = (() => {
  let groups, optionLists, text;
  const positions = new Map();
  const previews = new WeakMap();
  function preview(record) {
    if (!previews.has(record)) previews.set(record, stripHtml(record.content || ""));
    return previews.get(record);
  }
  function reset() {
    groups = null;
    optionLists = new Map();
    text = new WeakMap();
  }
  reset();
  function load(rows) {
    experiments = rows.map(normalizeCachedRecord);
    positions.clear();
    experiments.forEach((record, i) => positions.set(record.id, i));
    reset();
  }
  function upsert(record) {
    const row = normalizeCachedRecord(record);
    const i = positions.get(row.id);
    if (i === undefined) {
      positions.set(row.id, experiments.length);
      experiments.push(row);
    } else experiments[i] = row;
    groups = null;
    optionLists.clear();
  }
  function options(kind) {
    if (!optionLists.has(kind)) {
      const list = buildTaxonomyOptions(kind);
      optionLists.set(kind, { list, labels: new Map(list.map(item => [item.value, item.label])) });
    }
    return optionLists.get(kind);
  }
  function records(section) {
    if (!groups) {
      groups = new Map();
      for (const record of experiments) {
        if (isSurgeryRecord(record) || isAntibodyRecord(record)) continue;
        if (!groups.has(record.sectionId)) groups.set(record.sectionId, []);
        groups.get(record.sectionId).push(record);
      }
      for (const rows of groups.values()) rows.sort(compareNotebookDates);
    }
    const query = currentFilters.search.trim().toLowerCase();
    return (groups.get(section.id) || []).filter(record => {
      if (!currentFilters.showDeleted && isDeletedRecord(record)) return false;
      if (!query) return true;
      if (!text.has(record)) {
        text.set(record, [record.id, record.title, record.summary, record.project, record.startDate,
          preview(record), taxonomyLabel("statuses", record.status), taxonomyLabel("outcomes", record.outcome),
          ...(record.labels || []), ...Object.values(record.customFields || {})].join(" ").toLowerCase());
      }
      return text.get(record).includes(query);
    });
  }
  return { reset, load, upsert, options, records, preview };
})();

function normalizeCachedRecord(record) {
  if (isSurgeryRecord(record)) return normalizeSurgeryRecord(record);
  if (isAntibodyRecord(record)) return normalizeAntibodyRecord(record);
  return { ...record, recordType: record.recordType || "notebook",
    sectionId: record.sectionId || DEFAULT_SECTION_ID, customFields: record.customFields || {} };
}

function compareNotebookDates(a, b) {
  return (b.startDate || "").localeCompare(a.startDate || "") || (b.updatedAt || "").localeCompare(a.updatedAt || "");
}

function cacheSavedRecord(record) {
  NotebookIndex.upsert(record);
}

function recordLinks(record) {
  const result = {};
  if (typeof record.project === "string") result.project = record.project.trim();
  if (Array.isArray(record.relatedRecordIds)) {
    result.relatedRecordIds = [...new Set(record.relatedRecordIds.filter(id => typeof id === "string" && id && id !== record.id))];
  }
  return result;
}
