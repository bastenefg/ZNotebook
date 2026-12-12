const DB_NAME = "labbook-db";
const DB_VERSION = 4;
const STORE = "experiments";
const TAXONOMY_KEY = "labbook-taxonomy-v1";
const DRIVE_SETTINGS_KEY = "definitely-not-notion-drive-v1";
const BACKEND_CREDENTIAL_KEY = "definitely-not-notion-backend-credential-v1";
const TERMINATION_REMINDER_KEY_SUFFIX = "-termination-reminders-dismissed-v1";
const TERMINATION_REMINDER_KEY = `znotebook${TERMINATION_REMINDER_KEY_SUFFIX}`;
const TERMINATION_REMINDER_WINDOW_DAYS = 2;
const BACKEND_CONNECT_RETRY_DELAY_MS = 900;
const BACKEND_CONNECT_TIMEOUT_MS = 45000;
const AUTO_SYNC_RETRY_DELAYS_MS = [2000, 5000, 10000, 30000, 60000];
const EDITOR_IMAGE_MIN_WIDTH = 120;
const EDITOR_IMAGE_MAX_STORED_WIDTH = 4096;
const DEFAULT_SECTION_ID = "experiments";
const SURGERY_SECTION_ID = "__surgeries__";
const ANTIBODY_SECTION_ID = "__antibodies__";
const DEFAULT_RECORD_STATUS = "in-progress";
const DEFAULT_RECORD_OUTCOME = "pending";
const DEFAULT_RECORD_CONTENT = "<h2>Details</h2><ul><li></li></ul>";
const INFLAMMATION_STATUSES = [
  { value: "successful", label: "Successful" },
  { value: "partially-successful", label: "Partially successful" },
  { value: "non-successful", label: "Non successful" },
];
const ENDPOINT_RANGES = ["0-7", "8-14", "15-28", ">28"];

const DEFAULT_STATUSES = [
  { value: "planned", label: "Planned" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

const DEFAULT_OUTCOMES = [
  { value: "pending", label: "Pending" },
  { value: "success", label: "Success" },
  { value: "failure", label: "Failure" },
];

const DEFAULT_FIELD_LABELS = {
  appName: "ZNotebook",
  notebook: "Notebook",
  details: "Details",
  title: "Title",
  startDate: "Start date",
  status: "Status",
  outcome: "Outcome",
  labels: "Labels",
  summary: "Summary",
  updated: "Updated",
  actions: "Actions",
};

const LABEL_FIELDS = [
  { key: "appName", label: "App title" },
  { key: "notebook", label: "Page label" },
  { key: "details", label: "Detail panel" },
  { key: "title", label: "Title field" },
  { key: "startDate", label: "Date field" },
  { key: "status", label: "Status field" },
  { key: "outcome", label: "Outcome field" },
  { key: "labels", label: "Tags field" },
  { key: "summary", label: "Summary field" },
  { key: "updated", label: "Updated field" },
];

const CUSTOM_FIELD_TYPES = [
  { value: "text", label: "Text" },
  { value: "date", label: "Date" },
  { value: "number", label: "Number" },
];

const BUILTIN_COLUMNS = {
  startDate: { id: "startDate", kind: "builtin", field: "startDate", type: "date" },
  status: { id: "status", kind: "builtin", field: "status", type: "status" },
  outcome: { id: "outcome", kind: "builtin", field: "outcome", type: "outcome" },
  labels: { id: "labels", kind: "builtin", field: "labels", type: "labels" },
};

const ICONS = {
  add: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  arrowDown: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  arrowUp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  drive: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5 8.5 6h7l4.5 8.5"/><path d="M4 14.5 7 20h10l3-5.5z"/><path d="M8.5 6 12 14.5 15.5 6"/></svg>`,
  fileText: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7h-5V2"/><path d="M20 7a9 9 0 1 0 2 8"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a1.8 1.8 0 0 0 .4 2l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.8 1.8 0 0 0-2-.4 1.8 1.8 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.8 1.8 0 0 0-1-1.6 1.8 1.8 0 0 0-2 .4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.8 1.8 0 0 0 .4-2 1.8 1.8 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.8 1.8 0 0 0 1.6-1 1.8 1.8 0 0 0-.4-2l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.8 1.8 0 0 0 2 .4 1.8 1.8 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.8 1.8 0 0 0 1 1.6 1.8 1.8 0 0 0 2-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.8 1.8 0 0 0-.4 2 1.8 1.8 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.8 1.8 0 0 0-1.5 1z"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>`,
  backup: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7"/><path d="M4 7l2-3h12l2 3"/><path d="M9 14l3 3 3-3"/><path d="M12 10v7"/></svg>`,
  download: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M5 3h14"/></svg>`,
  print: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/><path d="M18 12h.01"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>`,
  restore: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4 16 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l1.5-3z"/><circle cx="12" cy="13" r="4"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h4"/></svg>`,
  checkCircle: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg>`,
  bold: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h7a4 4 0 0 1 0 8H7z"/><path d="M7 13h8a4 4 0 0 1 0 8H7z"/></svg>`,
  italic: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5h8M6 19h8M14 5l-4 14"/></svg>`,
  underline: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v6a5 5 0 0 0 10 0V5"/><path d="M5 21h14"/></svg>`,
  strikethrough: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6.5A6 6 0 0 1 12 4c2.6 0 4.6 1 5.8 2.8"/><path d="M6 17.2A7.3 7.3 0 0 0 12 20c3.1 0 5-1.4 5-3.5 0-1.2-.6-2.1-1.9-2.7"/><path d="M4 12h16"/></svg>`,
  bulletList: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></svg>`,
  orderedList: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M4 14h2l-2 4h2"/></svg>`,
  outdent: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><path d="M7 8l-4 4 4 4"/></svg>`,
  indent: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><path d="M3 8l4 4-4 4"/></svg>`,
  link: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/></svg>`,
  image: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 10h.01"/><path d="M21 15l-4.5-4.5L9 18"/></svg>`,
  video: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
  moveDiagonal: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M13 5h6v6M11 19H5v-6"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14l-4-4 4-4"/><path d="M5 10h9a6 6 0 1 1 0 12h-2"/></svg>`,
  redo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l4-4-4-4"/><path d="M19 10h-9a6 6 0 1 0 0 12h2"/></svg>`,
  removeFormat: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V5h11v2"/><path d="M9 5v7"/><path d="M12 19H5l9-9 5 5-4 4"/><path d="M5 19h14"/></svg>`,
};

const app = document.getElementById("app");
let db;
let experiments = [];
let activeExperiment = null;
let activeSurgery = null;
let activeAntibody = null;
let antibodyEditor = null;
let antibodyFilters = { search: "", application: "", validated: false, showDeleted: false };
let saveTimer = null;
let editorImageResizeCleanup = null;
const recordSaveQueues = new Map();
const localSaveOperations = new Set();
const failedLocalWrites = new Map();
const latestLocalRevisions = new Map();
let pendingDrafts = [];
const automaticSync = { timer: null, running: false, failures: 0, reconcile: false, blocked: false };
let renderedHash = "";
const editorLease = { owned: false, ready: false, busy: false, supported: true, requiresReload: false, release: null, request: null };
let importedLocalOnly = (() => {
  try { return localStorage.getItem("labbook-import-local-only") === "true"; } catch { return false; }
})();
let currentFilters = { search: "", showDeleted: false, showDeletedSections: false };
let surgeryFilters = {
  search: "",
  showDeleted: false,
  sortBy: { active: "performed", collected: "termination" },
  sortDirection: { active: "desc", collected: "desc" },
};
const surgeryUploadOperations = new Set();
let taxonomy = loadTaxonomy();
let driveSettings = loadDriveSettings();
let connectionAttempt = null;
let googleIdentityPromise = null;
let backendWarmup = null;
let driveState = {
  connected: false,
  connecting: false,
  syncing: false,
  error: "",
  accessToken: "",
  assetObjectUrls: [],
  recordModifiedTimes: {},
  recordRevisions: {},
  recordWriteProtocol: 0,
  status: "Local only",
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const now = () => new Date().toISOString();

function defaultColumns() {
  return ["startDate", "status", "outcome", "labels"].map((key) => ({
    ...BUILTIN_COLUMNS[key],
    label: DEFAULT_FIELD_LABELS[key],
  }));
}

function defaultSection(name = "Experiment") {
  return {
    id: DEFAULT_SECTION_ID,
    name,
    columns: defaultColumns(),
  };
}

function loadTaxonomy() {
  try {
    const saved = JSON.parse(localStorage.getItem(TAXONOMY_KEY) || "{}");
    const labels = normalizeSavedLabels(saved.labels);

    let sections = Array.isArray(saved.sections)
      ? saved.sections.map(normalizeSection).filter(Boolean)
      : [];

    if (!sections.length) {
      sections = [defaultSection(saved.labels?.recordSingular || "Experiment")];
    }

    if (Array.isArray(saved.customFields)) {
      const first = sections.find((section) => section.id === DEFAULT_SECTION_ID) || sections[0];
      saved.customFields.forEach((field) => {
        if (!field || !field.id || !field.label) return;
        if (first.columns.some((column) => column.id === field.id)) return;
        first.columns.push({
          id: field.id,
          kind: "custom",
          label: String(field.label).trim(),
          type: validFieldType(field.type),
        });
      });
    }

    return {
      statuses: Array.isArray(saved.statuses) ? saved.statuses : [],
      outcomes: Array.isArray(saved.outcomes) ? saved.outcomes : [],
      labels,
      sections,
    };
  } catch {
    return {
      statuses: [],
      outcomes: [],
      labels: {},
      sections: [defaultSection()],
    };
  }
}

function normalizeSavedLabels(value) {
  const labels = value && typeof value === "object" ? { ...value } : {};
  if (String(labels.appName || "").trim() === "Definitely not Notion") {
    delete labels.appName;
  }
  delete labels.recordSingular;
  delete labels.recordPlural;
  delete labels.record;
  return labels;
}

function normalizeSection(section) {
  if (!section || !section.name) return null;
  const seen = new Set();
  const columns = Array.isArray(section.columns) ? section.columns : [];
  const normalized = {
    id: section.id || `section-${slugifyOption(section.name)}`,
    name: String(section.name).trim(),
    columns: columns
      .map((column) => normalizeColumn(column))
      .filter(Boolean)
      .filter((column) => {
        if (seen.has(column.id)) return false;
        seen.add(column.id);
        return true;
      }),
  };
  if (section.deletedAt) normalized.deletedAt = String(section.deletedAt);
  return normalized;
}

function loadDriveSettings() {
  const hosted = window.DEFINITELY_NOT_NOTION_CONFIG || {};
  try {
    const saved = JSON.parse(localStorage.getItem(DRIVE_SETTINGS_KEY) || "{}");
    return {
      clientId: saved.clientId || hosted.googleClientId || "",
      backendUrl: normalizeBackendUrl(saved.backendUrl || hosted.backendUrl || ""),
      configuredByHost: Boolean(hosted.googleClientId && hosted.backendUrl),
    };
  } catch {
    return {
      clientId: hosted.googleClientId || "",
      backendUrl: normalizeBackendUrl(hosted.backendUrl || ""),
      configuredByHost: Boolean(hosted.googleClientId && hosted.backendUrl),
    };
  }
}

function saveDriveSettings(settings) {
  requireEditorLease();
  const hosted = window.DEFINITELY_NOT_NOTION_CONFIG || {};
  driveSettings = {
    clientId: settings.clientId || "",
    backendUrl: normalizeBackendUrl(settings.backendUrl || ""),
    configuredByHost: Boolean(hosted.googleClientId && hosted.backendUrl),
  };
  localStorage.setItem(DRIVE_SETTINGS_KEY, JSON.stringify(driveSettings));
}

function normalizeBackendUrl(value = "") {
  return String(value).trim().replace(/\/+$/, "");
}

function normalizeColumn(column) {
  if (!column) return null;
  if (column.kind === "builtin" && BUILTIN_COLUMNS[column.field]) {
    return {
      ...BUILTIN_COLUMNS[column.field],
      ...(column.hidden === true ? { hidden: true } : {}),
      label: String(column.label || DEFAULT_FIELD_LABELS[column.field]).trim(),
    };
  }
  if (!column.id || !column.label) return null;
  return {
    id: column.id,
    ...(column.hidden === true ? { hidden: true } : {}),
    kind: "custom",
    label: String(column.label).trim(),
    type: validFieldType(column.type),
  };
}

function validFieldType(type) {
  return CUSTOM_FIELD_TYPES.some((item) => item.value === type) ? type : "text";
}

function saveTaxonomy() {
  requireEditorLease();
  NotebookIndex.reset();
  try {
    NotebookSync.stage(taxonomy);
    localStorage.setItem(TAXONOMY_KEY, JSON.stringify(taxonomy));
  } catch (error) {
    window.alert("This device could not store all section changes. Download your settings and free up storage before continuing.");
    throw error;
  }
  NotebookSync.show();
  if (driveState.connected) {
    driveSaveConfig().catch(handleDriveError);
  }
}

function normalizeTaxonomyOptions(options) {
  const used = new Set();
  return (Array.isArray(options) ? options : [])
    .map((option) => {
      if (!option) return null;
      const label = String(option.label || option.value || "").trim();
      if (!label) return null;
      const value = String(option.value || slugifyOption(label)).trim();
      if (!value || used.has(value)) return null;
      used.add(value);
      return { value, label };
    })
    .filter(Boolean);
}

function normalizeBackupTaxonomy(value) {
  const source = value && typeof value === "object" ? value : {};
  const labels = normalizeSavedLabels(source.labels);
  const importedSections = Array.isArray(source.sections)
    ? source.sections.map(normalizeSection).filter(Boolean)
    : [];
  const normalizedSections = importedSections.length ? importedSections : [defaultSection()];


  return {
    statuses: normalizeTaxonomyOptions(source.statuses),
    outcomes: normalizeTaxonomyOptions(source.outcomes),
    labels: Object.fromEntries(
      Object.entries(labels)
        .filter(([, label]) => String(label || "").trim())
        .map(([key, label]) => [key, String(label).trim()]),
    ),
    sections: normalizedSections,
  };
}

function term(key) {
  const saved = taxonomy.labels && taxonomy.labels[key];
  return saved || DEFAULT_FIELD_LABELS[key] || humanizeOption(key);
}

function termLower(key) {
  return term(key).toLowerCase();
}

function sections() {
  if (!Array.isArray(taxonomy.sections) || !taxonomy.sections.length) {
    taxonomy.sections = [defaultSection()];
  }
  return taxonomy.sections;
}

function isDeletedSection(section) {
  return Boolean(section && section.deletedAt);
}

function visibleSections() {
  return sections().filter(
    (section) => currentFilters.showDeletedSections || !isDeletedSection(section),
  );
}

function sectionById(sectionId) {
  return sections().find((section) => section.id === sectionId) || sections()[0];
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function stripHtml(html = "") {
  const template = document.createElement("template");
  template.innerHTML = html;
  return (template.content.textContent || "").replace(/\s+/g, " ").trim();
}

function sanitizeHtml(html = "", forStorage = false) {
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content
    .querySelectorAll("script, style, iframe, object, embed, link, meta")
    .forEach((node) => node.remove());

  template.content.querySelectorAll("*").forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      const allowedByTag = {
        A: ["href", "title", "target", "rel"],
        IMG: ["src", "alt", "title", "width", "data-drive-file-id", "data-drive-mime"],
        VIDEO: ["src", "title", "controls", "data-drive-file-id", "data-drive-mime"],
        SOURCE: ["src", "type", "data-drive-file-id", "data-drive-mime"],
      };
      const allowed = allowedByTag[element.tagName] || [];

      if (name.startsWith("on") || name === "style" || name === "class" || name === "id") {
        element.removeAttribute(attribute.name);
        return;
      }

      if (!allowed.includes(name)) {
        element.removeAttribute(attribute.name);
        return;
      }

      if ((name === "href" || name === "src") && /^javascript:/i.test(value)) {
        element.removeAttribute(attribute.name);
      }

      if (element.tagName === "IMG" && name === "width") {
        const width = Number(value);
        if (
          !Number.isInteger(width) ||
          width < EDITOR_IMAGE_MIN_WIDTH ||
          width > EDITOR_IMAGE_MAX_STORED_WIDTH
        ) {
          element.removeAttribute(attribute.name);
        } else {
          element.setAttribute("width", String(width));
        }
      }
    });

    if (element.tagName === "A" && element.getAttribute("href")) {
      element.setAttribute("target", "_blank");
      element.setAttribute("rel", "noopener noreferrer");
    }

    if (element.tagName === "VIDEO") {
      element.setAttribute("controls", "");
    }
    if (forStorage && element.dataset.driveFileId) {
      element.setAttribute("src", `drive-asset:${element.dataset.driveFileId}`);
    }
  });

  return template.innerHTML;
}

function prepareContentForSave(html = "") {
  return sanitizeHtml(NotebookMedia.restoreSources(html), true);
}

function hydrateDriveMedia(root) {
  return NotebookMedia.hydrate(root);
}

function humanizeOption(value = "") {
  const text = String(value).trim().replace(/[-_]+/g, " ");
  if (!text) return "Unknown";
  return text.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function slugifyOption(value) {
  return (
    String(value)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || uid()
  );
}

function uniqueValue(label, usedValues) {
  const base = slugifyOption(label);
  let value = base;
  let count = 2;

  while (usedValues.has(value)) {
    value = `${base}-${count}`;
    count += 1;
  }

  return value;
}

function uniquePrefixedId(prefix, label, usedValues) {
  const base = `${prefix}-${slugifyOption(label)}`;
  let value = base;
  let count = 2;

  while (usedValues.has(value)) {
    value = `${base}-${count}`;
    count += 1;
  }

  return value;
}

function formatDate(value) {
  if (!value) return "No date";
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function calendarDayNumber(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp / 86400000;
}

function normalizeEndpointDays(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const days = Number(value);
  return Number.isInteger(days) && days >= 0 ? days : null;
}

function calculatePlannedTerminationDate(surgeryDate, endpointDays) {
  const startDay = calendarDayNumber(surgeryDate);
  const days = normalizeEndpointDays(endpointDays);
  if (startDay === null || days === null) return "";

  const date = new Date((startDay + days) * 86400000);
  const year = date.getUTCFullYear();
  if (Number.isNaN(date.getTime()) || year < 1 || year > 9999) return "";
  return date.toISOString().slice(0, 10);
}

function daysBetweenDates(startValue, endValue) {
  const startDay = calendarDayNumber(startValue);
  const endDay = calendarDayNumber(endValue);
  if (startDay === null || endDay === null) return null;
  return endDay - startDay;
}

function formatElapsedDays(days) {
  if (!Number.isInteger(days)) return "Not available";
  if (days < 0) return "Check dates";
  return `${days} ${days === 1 ? "day" : "days"}`;
}

function formatEndpointDays(value) {
  const days = normalizeEndpointDays(value);
  return days === null ? "Not set" : formatElapsedDays(days);
}

function animalAgeAtSurgery(record) {
  const days = daysBetweenDates(record.dateOfBirth, record.surgeryDate);
  return days !== null && days >= 0 ? days : null;
}

function formatAnimalAge(record) {
  if (!record.dateOfBirth) return "Not recorded";
  const days = animalAgeAtSurgery(record);
  if (days === null) return "Check birth and surgery dates";
  const weeks = Math.floor(days / 7);
  return `${formatElapsedDays(days)} (${weeks} ${weeks === 1 ? "week" : "weeks"}, ${formatElapsedDays(days % 7)})`;
}

function surgeryAnimalFieldsMarkup(record = {}, prefix = "new", locked = false) {
  const disabled = locked ? "disabled" : "";
  return `
    <div class="field-group">
      <label class="field-label" for="${prefix}DateOfBirth">Animal date of birth</label>
      <input id="${prefix}DateOfBirth" class="field" name="dateOfBirth" type="date" value="${escapeHtml(record.dateOfBirth || "")}" ${disabled} data-date-of-birth-input />
      <output class="planned-termination-preview" aria-live="polite">
        <span>Age at surgery</span><strong data-animal-age-value>${escapeHtml(formatAnimalAge(record))}</strong>
      </output>
    </div>
    <div class="surgery-animal-fields">
      <div class="field-group">
        <label class="field-label" for="${prefix}AnimalSex">Animal sex (M/F)</label>
        <select id="${prefix}AnimalSex" class="select" name="animalSex" ${disabled}>
          <option value="">Not recorded</option>
          <option value="M" ${record.animalSex === "M" ? "selected" : ""}>M</option>
          <option value="F" ${record.animalSex === "F" ? "selected" : ""}>F</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="${prefix}SurgeonName">Surgeon name</label>
        <input id="${prefix}SurgeonName" class="field" name="surgeonName" value="${escapeHtml(record.surgeonName || "")}" ${disabled} />
      </div>
    </div>`;
}

function bindAnimalAgePreview(form, record = {}) {
  const dateInput = form.querySelector("[data-surgery-date-input]");
  const birthInput = form.querySelector("[data-date-of-birth-input]");
  const output = form.querySelector("[data-animal-age-value]");
  const update = () => {
    birthInput.max = dateInput.value;
    const age = daysBetweenDates(birthInput.value, dateInput.value);
    birthInput.setCustomValidity(birthInput.value && (age === null || age < 0)
      ? "Date of birth must be on or before the surgery date." : "");
    dateInput.setCustomValidity(record.terminationDate && dateInput.value > record.terminationDate
      ? "Surgery date must be on or before the termination date." : "");
    output.textContent = formatAnimalAge({ dateOfBirth: birthInput.value, surgeryDate: dateInput.value });
  };
  dateInput.addEventListener("input", update);
  birthInput.addEventListener("input", update);
  update();
}

function inflammationLabel(value) {
  return INFLAMMATION_STATUSES.find(option => option.value === value)?.label || "Not assessed";
}

function surgeryEndpointDays(record, view) {
  return view === "collected"
    ? normalizeEndpointDays(daysBetweenDates(record.surgeryDate, record.terminationDate))
    : normalizeEndpointDays(record.plannedEndpointDays);
}

function surgeryEndpointRange(record, view) {
  const days = surgeryEndpointDays(record, view);
  return days === null ? "unknown" : ENDPOINT_RANGES[days <= 7 ? 0 : days <= 14 ? 1 : days <= 28 ? 2 : 3];
}

function endpointRangeLabel(range) {
  return range === "unknown" ? "Not available" : `${range.replace("-", "–")} days`;
}

function bindPlannedTerminationPreview(root) {
  const dateInput = root.querySelector("[data-surgery-date-input]");
  const endpointInput = root.querySelector("[data-endpoint-days-input]");
  const output = root.querySelector("[data-planned-termination-value]");
  if (!dateInput || !endpointInput || !output) return;

  const update = () => {
    const plannedDate = calculatePlannedTerminationDate(dateInput.value, endpointInput.value);
    output.textContent = plannedDate ? formatDate(plannedDate) : "Not set";
  };

  dateInput.addEventListener("input", update);
  endpointInput.addEventListener("input", update);
  update();
}

function formatUpdated(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function classFor(prefix, value) {
  const defaults = prefix === "status" ? DEFAULT_STATUSES : DEFAULT_OUTCOMES;
  const isDefault = defaults.some((option) => option.value === value);
  return isDefault ? `${prefix}-${value}` : `${prefix}-custom`;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        const store = database.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("startDate", "startDate");
        store.createIndex("status", "status");
        store.createIndex("outcome", "outcome");
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!database.objectStoreNames.contains("pendingWrites")) {
        database.createObjectStore("pendingWrites", { keyPath: "key" });
      }
      if (!database.objectStoreNames.contains("workspaceMeta")) {
        database.createObjectStore("workspaceMeta", { keyPath: "backendUrl" });
      }
      if (!database.objectStoreNames.contains("restoredAssets")) database.createObjectStore("restoredAssets");
      if (event.oldVersion === 1 && driveSettings.backendUrl && !importedLocalOnly) {
        const previous = request.transaction.objectStore(STORE).getAll();
        previous.onsuccess = () => {
          const drafts = request.transaction.objectStore("pendingWrites");
          previous.result.forEach((record) => drafts.put({
            key: `${driveSettings.backendUrl}\n${record.id}`, backendUrl: driveSettings.backendUrl,
            recordId: record.id, record, revision: uid(), baseModifiedTime: "", needsReview: true,
            reason: "Recovered from the previous app version. Compare this device's copy with Drive before saving.",
          }));
        };
      }
    };

    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        editorLease.ready = false;
        editorLease.requiresReload = true;
        clearTimeout(saveTimer);
        saveTimer = null;
        connectionAttempt?.controller.abort();
        updateEditorLeaseUi();
      };
      resolve(request.result);
    };
    request.onblocked = () => {
      app.textContent = "Close other notebook tabs, then reload to finish updating local save protection.";
    };
    request.onerror = () => reject(request.error);
  });
}

function tx(mode = "readonly") {
  return db.transaction(STORE, mode).objectStore(STORE);
}

function getAllExperiments() {
  return new Promise((resolve, reject) => {
    const request = tx().getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

function getExperiment(id) {
  return new Promise((resolve, reject) => {
    const request = tx().get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function putExperiment(experiment) {
  requireEditorLease();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite", { durability: "strict" });
    transaction.objectStore(STORE).put(experiment);
    transaction.oncomplete = () => resolve(experiment);
    transaction.onabort = transaction.onerror = () => reject(transaction.error || new Error("Local save was interrupted."));
  });
}

function isDeletedRecord(record) {
  return Boolean(record && record.deletedAt);
}

function replaceAllExperiments(records, originals = new Map()) {
  requireEditorLease();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE, "restoredAssets", "workspaceMeta"], "readwrite", { durability: "strict" });
    transaction.objectStore("workspaceMeta").clear();
    const store = transaction.objectStore(STORE);
    const assets = transaction.objectStore("restoredAssets");
    assets.clear();
    originals.forEach((blob, id) => assets.put(blob, id));
    store.clear();
    records.forEach((record) => store.put(record));
    transaction.oncomplete = () => resolve();
    transaction.onabort = transaction.onerror = () => reject(transaction.error || new Error("Local import was interrupted."));
  });
}

function stageRecordSave(experiment) {
  requireEditorLease();
  // Capture the record now; navigation and later edits must not change this write.
  const record = JSON.parse(JSON.stringify(experiment));
  const backendUrl = importedLocalOnly ? "" : driveSettings.backendUrl;
  const revision = uid();
  latestLocalRevisions.set(record.id, revision);
  const draft = { key: `${backendUrl}\n${record.id}`, backendUrl, recordId: record.id, record, revision,
    baseModifiedTime: Object.prototype.hasOwnProperty.call(driveState.recordModifiedTimes, record.id)
      ? driveState.recordModifiedTimes[record.id] : undefined,
    baseRevision: Object.prototype.hasOwnProperty.call(driveState.recordRevisions, record.id)
      ? driveState.recordRevisions[record.id] : undefined };
  const operation = Promise.resolve().then(async () => {
    try {
      const staged = backendUrl ? await NotebookPersistence.stageDraft(db, draft) : null;
      if (!backendUrl) await putExperiment(record);
      if (staged) {
        pendingDrafts = [...pendingDrafts.filter(item => item.key !== staged.key), staged];
        scheduleAutomaticSync();
      }
      cacheSavedRecord(record);
      if (latestLocalRevisions.get(record.id) === revision) failedLocalWrites.delete(record.id);
    } catch (error) {
      if (latestLocalRevisions.get(record.id) === revision) failedLocalWrites.set(record.id, { record, error });
      throw error;
    } finally {
      localSaveOperations.delete(operation);
      updateSaveUi();
    }
  });
  localSaveOperations.add(operation);
  updateSaveUi();
  return operation;
}

async function waitForLocalSaves() {
  while (localSaveOperations.size) await Promise.allSettled([...localSaveOperations]);
  return failedLocalWrites.size === 0;
}

async function refreshPendingDrafts() {
  if (!db) return;
  pendingDrafts = driveSettings.backendUrl ? await NotebookPersistence.getDrafts(db, driveSettings.backendUrl) : [];
  updateSaveUi();
  scheduleAutomaticSync();
}

async function saveExperimentRecord(experiment) {
  await stageRecordSave(experiment);
  if (!importedLocalOnly) await flushRecordDraft(experiment.id);
}

function flushRecordDraft(recordId) {
  if (!canEditNotebook()) return Promise.resolve();
  const backendUrl = driveSettings.backendUrl;
  const key = `${backendUrl}\n${recordId}`;
  if (recordSaveQueues.has(key)) return recordSaveQueues.get(key);
  if (!driveState.connected || driveState.connecting || driveState.readingWorkspace || importedLocalOnly) return Promise.resolve();
  const session = driveState;
  const credential = session.accessToken;
  const operation = withWorkspaceLock(backendUrl, async () => {
    while (canEditNotebook() && driveState === session && session.connected && session.accessToken === credential && !session.connecting && !session.readingWorkspace) {
      const draft = await NotebookPersistence.getDraft(db, key);
      if (!draft || draft.needsReview) break;
      try {
        // Persist the exact attempted bytes before sending. A lost response can
        // then be reconciled with Drive without treating our own save as a conflict.
        if (!await NotebookMedia.prepareDraft(draft, session, credential)) continue;
        const attempted = await NotebookPersistence.markDraftAttempt(db, { key, revision: draft.revision });
        if (!attempted) continue;
        const saved = await driveSaveRecord(attempted.record, attempted.baseRevision, attempted.baseModifiedTime);
        if (!saved?.modifiedTime || !saved?.revision) throw new Error("Drive did not confirm a protected save. Reconnect to check it safely.");
        await NotebookPersistence.acknowledgeDraft(db, { key, revision: draft.revision, modifiedTime: saved.modifiedTime, remoteRevision: saved.revision, fileId: saved.fileId, version: saved.version });
        if (driveState === session && driveSettings.backendUrl === backendUrl) {
          session.recordModifiedTimes[recordId] = saved.modifiedTime;
          session.recordRevisions[recordId] = saved.revision;
        }
      } catch (error) {
        if (error.status === 409) {
          automaticSync.reconcile = true;
          await NotebookPersistence.updateDraftReview(db, { key, revision: draft.revision, reason: "The Drive copy changed. Your local draft is preserved." });
          // Mark the latest revision too: typing during the request must not bypass a conflict.
          const latest = await NotebookPersistence.getDraft(db, key);
          if (latest) await NotebookPersistence.updateDraftReview(db, { key, revision: latest.revision, reason: "The Drive copy changed. Your local draft is preserved." });
        } else if (driveState === session && session.accessToken === credential) {
          handleDriveError(error, { notify: false });
        }
        break;
      }
    }
  }).finally(async () => {
    if (recordSaveQueues.get(key) === operation) recordSaveQueues.delete(key);
    await refreshPendingDrafts();
  });
  recordSaveQueues.set(key, operation);
  updateSaveUi();
  return operation;
}

function withWorkspaceLock(backendUrl, action) {
  // Coordinate snapshot reads and writes between tabs sharing this browser.
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(`notebook-workspace:${backendUrl}`, action);
  }
  return Promise.resolve().then(action);
}

async function flushPendingWrites() {
  if (!canEditNotebook()) return false;
  if (!await waitForLocalSaves()) return false;
  await refreshPendingDrafts();
  if (hasPendingConfig()) await driveSaveConfig();
  // Serial uploads avoid a burst of Drive writes when an offline session reconnects.
  for (const draft of pendingDrafts) await flushRecordDraft(draft.recordId);
  return true;
}

function automaticSyncEligible() {
  return canEditNotebook() && !importedLocalOnly && !automaticSync.blocked &&
    Boolean(driveSettings.backendUrl && driveSettings.clientId) &&
    document.visibilityState !== "hidden" &&
    (typeof navigator === "undefined" || navigator.onLine !== false) &&
    isJwtLikelyValid(savedBackendCredential()) &&
    (pendingDrafts.some((draft) => !draft.needsReview || automaticSync.reconcile) ||
      NotebookSync.eligible() || (hasPendingConfig() && automaticSync.reconcile));
}

function scheduleAutomaticSync({ immediate = false } = {}) {
  if (!automaticSyncEligible()) {
    if (automaticSync.timer !== null) window.clearTimeout(automaticSync.timer);
    automaticSync.timer = null;
    if (!pendingDrafts.length && !hasPendingConfig()) automaticSync.failures = 0;
    return;
  }
  if (automaticSync.running) return;
  if (automaticSync.timer !== null) {
    if (!immediate) return;
    window.clearTimeout(automaticSync.timer);
  }
  const delay = immediate ? 0 : AUTO_SYNC_RETRY_DELAYS_MS[Math.min(automaticSync.failures, AUTO_SYNC_RETRY_DELAYS_MS.length - 1)];
  automaticSync.timer = window.setTimeout(() => {
    automaticSync.timer = null;
    runAutomaticSync().catch((error) => console.warn("Automatic sync paused", error));
  }, delay);
}

async function runAutomaticSync() {
  if (automaticSync.running || !automaticSyncEligible()) return;
  if (driveState.connecting || driveState.syncing || recordSaveQueues.size) {
    scheduleAutomaticSync();
    return;
  }
  automaticSync.running = true;
  const session = driveState;
  const credential = session.accessToken;
  try {
    if (!driveState.connected) {
      // Always read before retrying an interrupted upload: it may have committed.
      await connectDrive(savedBackendCredential(), { background: true });
    } else {
      if (automaticSync.reconcile) {
        if (!await loadDriveWorkspace({ background: true })) return;
        automaticSync.reconcile = false;
      }
      await flushPendingWrites();
    }
  } catch (error) {
    if (driveState === session && session.connected && session.accessToken === credential) handleDriveError(error, { notify: false });
    // connectDrive already preserves drafts and records the connection error.
    console.warn("Automatic sync will resume when the connection is available", error);
  } finally {
    automaticSync.running = false;
    scheduleAutomaticSync();
    updateSaveUi();
  }
}

async function retryPendingSync() {
  if (!canEditNotebook()) return;
  automaticSync.blocked = false;
  automaticSync.failures = 0;
  if (!isJwtLikelyValid(savedBackendCredential())) return openDriveDialog();
  automaticSync.reconcile = true;
  scheduleAutomaticSync({ immediate: true });
}

async function markExperimentDeleted(experiment) {
  const timestamp = now();
  const deletedRecord = {
    ...experiment,
    deletedAt: experiment.deletedAt || timestamp,
    updatedAt: timestamp,
  };
  await saveExperimentRecord(deletedRecord);
  return deletedRecord;
}

async function restoreExperimentRecord(experiment) {
  const restoredRecord = {
    ...experiment,
    deletedAt: "",
    updatedAt: now(),
  };
  delete restoredRecord.deletedAt;
  await saveExperimentRecord(restoredRecord);
  return restoredRecord;
}

function isSurgeryRecord(record) {
  return Boolean(record && record.recordType === "surgery");
}

function isAntibodyRecord(record) {
  return Boolean(record && record.recordType === "antibody");
}

function normalizeAntibodyProtocol(protocol = {}) {
  const normalized = {
    id: String(protocol.id || uid()),
    application: ["IHC", "IF"].includes(protocol.application) ? protocol.application : "IHC",
    validation: ["unverified", "testing", "validated"].includes(protocol.validation) ? protocol.validation : "unverified",
  };
  for (const key of ["context", "concentration", "retrieval", "incubation", "notes"]) {
    normalized[key] = String(protocol[key] || "");
  }
  return normalized;
}

function normalizeAntibodyRecord(record) {
  const timestamp = now();
  const normalized = {
    id: String(record.id || uid()),
    recordType: "antibody",
    ...recordLinks(record),
    sectionId: ANTIBODY_SECTION_ID,
    title: String(record.title || "Untitled antibody"),
    protocols: (Array.isArray(record.protocols) ? record.protocols : [])
      .filter((protocol) => protocol && typeof protocol === "object")
      .map(normalizeAntibodyProtocol),
    createdAt: String(record.createdAt || timestamp),
    updatedAt: String(record.updatedAt || timestamp),
  };
  for (const key of ["catalogNumber", "manufacturer", "host", "reactiveSpecies", "clone", "lot", "storage", "productUrl", "notes"]) {
    normalized[key] = String(record[key] || "");
  }
  if (record.deletedAt) normalized.deletedAt = String(record.deletedAt);
  return normalized;
}

function normalizedRecordDate(value, fallback = today()) {
  const candidate = String(value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : fallback;
}

function normalizeSurgeryPhoto(photo) {
  if (!photo || typeof photo !== "object") return null;
  const driveFileId = String(photo.driveFileId || "").trim();
  const candidateDataUrl = String(photo.dataUrl || "").trim();
  const dataUrl = /^data:image\/[a-z0-9.+-]+;base64,/i.test(candidateDataUrl)
    ? candidateDataUrl
    : "";
  if (!driveFileId && !dataUrl) return null;

  return {
    id: String(photo.id || uid()),
    name: String(photo.name || "Surgery photo"),
    mimeType: String(photo.mimeType || "image/jpeg"),
    driveFileId,
    dataUrl,
    createdAt: String(photo.createdAt || now()),
  };
}

function normalizeSurgeryRecord(record) {
  const timestamp = now();
  const surgeryDate = normalizedRecordDate(record.surgeryDate || record.startDate);
  const normalized = {
    id: String(record.id || uid()),
    recordType: "surgery",
    ...recordLinks(record),
    sectionId: SURGERY_SECTION_ID,
    title: String(record.title || record.name || "Untitled surgery"),
    surgeryDate,
    startDate: surgeryDate,
    dateOfBirth: calendarDayNumber(record.dateOfBirth) === null ? "" : String(record.dateOfBirth),
    animalSex: ["M", "F"].includes(record.animalSex) ? record.animalSex : "",
    surgeonName: String(record.surgeonName || ""),
    plannedEndpointDays: normalizeEndpointDays(record.plannedEndpointDays),
    surgeryNotes: String(record.surgeryNotes || record.notes || ""),
    surgeryPhotos: (Array.isArray(record.surgeryPhotos) ? record.surgeryPhotos : [])
      .map(normalizeSurgeryPhoto)
      .filter(Boolean),
    terminationDate: record.terminationDate
      ? normalizedRecordDate(record.terminationDate, surgeryDate)
      : "",
    terminationNotes: String(record.terminationNotes || ""),
    inflammationStatus: INFLAMMATION_STATUSES.some(option => option.value === record.inflammationStatus)
      ? record.inflammationStatus : "",
    inflammationNotes: String(record.inflammationNotes || ""),
    histologySlides: (Array.isArray(record.histologySlides) ? record.histologySlides : [])
      .map(normalizeHistologySlide).filter(Boolean),
    terminationPhotos: (Array.isArray(record.terminationPhotos) ? record.terminationPhotos : [])
      .map(normalizeSurgeryPhoto)
      .filter(Boolean),
    terminatedAt: String(record.terminatedAt || ""),
    createdAt: String(record.createdAt || timestamp),
    updatedAt: String(record.updatedAt || timestamp),
  };
  if (record.deletedAt) normalized.deletedAt = String(record.deletedAt);
  return normalized;
}

function createSurgery(seed = {}) {
  return normalizeSurgeryRecord({
    id: uid(),
    recordType: "surgery",
    title: seed.title || "Untitled surgery",
    surgeryDate: seed.surgeryDate || today(),
    dateOfBirth: seed.dateOfBirth,
    animalSex: seed.animalSex,
    surgeonName: seed.surgeonName,
    plannedEndpointDays: seed.plannedEndpointDays,
    surgeryNotes: seed.surgeryNotes || "",
    surgeryPhotos: [],
    terminationDate: "",
    terminationNotes: "",
    terminationPhotos: [],
    createdAt: now(),
    updatedAt: now(),
  });
}

function createExperiment(section, seed = {}) {
  const timestamp = now();
  return {
    id: uid(),
    recordType: "notebook",
    sectionId: section.id,
    title: seed.title || `Untitled ${section.name}`,
    startDate: seed.startDate || today(),
    status: seed.status || DEFAULT_RECORD_STATUS,
    outcome: seed.outcome || DEFAULT_RECORD_OUTCOME,
    labels: seed.labels || [],
    summary: seed.summary || "",
    customFields: seed.customFields || {},
    content: seed.content || DEFAULT_RECORD_CONTENT,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

async function loadExperiments() {
  NotebookIndex.load(await getAllExperiments());
}

function taxonomyOptions(kind) {
  return NotebookIndex.options(kind).list;
}

function buildTaxonomyOptions(kind) {
  const defaults = kind === "statuses" ? DEFAULT_STATUSES : DEFAULT_OUTCOMES;
  const custom = taxonomy[kind] || [];
  const field = kind === "statuses" ? "status" : "outcome";
  const seen = new Set();
  const options = [];

  [...defaults, ...custom].forEach((option) => {
    if (!option || !option.value || seen.has(option.value)) return;
    seen.add(option.value);
    options.push({
      value: option.value,
      label: option.label || humanizeOption(option.value),
    });
  });

  experiments.forEach((experiment) => {
    const value = experiment[field];
    if (!value || seen.has(value)) return;
    seen.add(value);
    options.push({ value, label: humanizeOption(value) });
  });

  return options.sort((a, b) => {
    const aDefault = defaults.some((option) => option.value === a.value);
    const bDefault = defaults.some((option) => option.value === b.value);
    if (aDefault !== bDefault) return aDefault ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
}

function taxonomyLabel(kind, value) {
  return NotebookIndex.options(kind).labels.get(value) || humanizeOption(value);
}

function addTaxonomyOption(kind, label) {
  const cleanLabel = String(label || "").trim().replace(/\s+/g, " ");
  if (!cleanLabel) return null;

  const options = taxonomyOptions(kind);
  const match = options.find(
    (option) =>
      option.value.toLowerCase() === cleanLabel.toLowerCase() ||
      option.label.toLowerCase() === cleanLabel.toLowerCase(),
  );

  if (match) return match;

  const usedValues = new Set(options.map((option) => option.value));
  const option = {
    value: uniqueValue(cleanLabel, usedValues),
    label: cleanLabel,
  };
  taxonomy[kind] = [...(taxonomy[kind] || []), option].sort((a, b) =>
    a.label.localeCompare(b.label),
  );
  saveTaxonomy();
  return option;
}

function optionList(options, selected) {
  return options
    .map(
      (option) =>
        `<option value="${escapeHtml(option.value)}" ${
          selected === option.value ? "selected" : ""
        }>${escapeHtml(option.label)}</option>`,
    )
    .join("");
}

function sectionRecords(section) {
  return NotebookIndex.records(section);
}

function loadDismissedTerminationReminders() {
  try {
    const current = localStorage.getItem(TERMINATION_REMINDER_KEY);
    if (current !== null) {
      const saved = JSON.parse(current);
      return new Set(Array.isArray(saved) ? saved.map(String) : []);
    }
    // Older releases prefixed the same reminder list with their display brand.
    const legacyKeys = Object.keys(localStorage).filter((key) => key.endsWith(TERMINATION_REMINDER_KEY_SUFFIX));
    if (legacyKeys.length !== 1) return new Set();
    const legacy = JSON.parse(localStorage.getItem(legacyKeys[0]));
    if (!Array.isArray(legacy) || legacy.length > 200 || !legacy.every((entry) => {
      if (typeof entry !== "string") return false;
      const separator = entry.lastIndexOf(":");
      return separator > 0 && calendarDayNumber(entry.slice(separator + 1)) !== null;
    })) return new Set();
    return new Set(legacy);
  } catch {
    return new Set();
  }
}

function terminationReminderKey(record, plannedDate) {
  return `${record.id}:${plannedDate}`;
}

function terminationReminderItems() {
  const dismissed = loadDismissedTerminationReminders();
  const currentDate = today();

  return surgeryRecords()
    .filter((record) => !record.terminationDate)
    .map((record) => {
      const plannedDate = calculatePlannedTerminationDate(
        record.surgeryDate,
        record.plannedEndpointDays,
      );
      const daysUntil = plannedDate ? daysBetweenDates(currentDate, plannedDate) : null;
      return {
        record,
        plannedDate,
        daysUntil,
        key: plannedDate ? terminationReminderKey(record, plannedDate) : "",
      };
    })
    .filter(
      (item) =>
        item.plannedDate &&
        Number.isInteger(item.daysUntil) &&
        item.daysUntil <= TERMINATION_REMINDER_WINDOW_DAYS &&
        !dismissed.has(item.key),
    )
    .sort(
      (a, b) =>
        a.plannedDate.localeCompare(b.plannedDate) ||
        a.record.title.localeCompare(b.record.title),
    );
}

function terminationReminderTiming(daysUntil) {
  if (daysUntil < -1) return `${Math.abs(daysUntil)} days overdue`;
  if (daysUntil === -1) return "1 day overdue";
  if (daysUntil === 0) return "Due today";
  if (daysUntil === 1) return "Due tomorrow";
  return `Due in ${daysUntil} days`;
}

function terminationReminderMarkup(items) {
  if (!items.length) return "";
  const visibleItems = items.slice(0, 4);
  const remaining = items.length - visibleItems.length;
  const heading =
    items.length === 1 ? "Termination reminder" : `${items.length} termination reminders`;

  return `
    <aside class="termination-reminder" aria-label="Planned termination reminders">
      <span class="termination-reminder-icon" aria-hidden="true">${ICONS.bell}</span>
      <div class="termination-reminder-content">
        <strong class="termination-reminder-title">${heading}</strong>
        <div class="termination-reminder-items">
          ${visibleItems
            .map(
              (item) => `
                <a class="termination-reminder-item" href="#/surgery/${escapeHtml(item.record.id)}">
                  <span class="termination-reminder-name">${escapeHtml(item.record.title)}</span>
                  <span class="termination-reminder-meta">
                    <span>${escapeHtml(formatDate(item.plannedDate))}</span>
                    <span class="termination-reminder-timing ${
                      item.daysUntil < 0 ? "is-overdue" : ""
                    }">${escapeHtml(terminationReminderTiming(item.daysUntil))}</span>
                  </span>
                </a>
              `,
            )
            .join("")}
          ${
            remaining > 0
              ? `<a class="termination-reminder-more" href="#/surgeries">View ${remaining} more</a>`
              : ""
          }
        </div>
      </div>
      <button class="icon-btn termination-reminder-dismiss" type="button" title="Dismiss reminders" aria-label="Dismiss termination reminders" data-action="dismiss-termination-reminders">${ICONS.close}</button>
    </aside>
  `;
}

function dismissTerminationReminders(items) {
  const dismissed = loadDismissedTerminationReminders();
  items.forEach((item) => dismissed.add(item.key));
  try {
    localStorage.setItem(
      TERMINATION_REMINDER_KEY,
      JSON.stringify(Array.from(dismissed).slice(-200)),
    );
  } catch {
    // The banner can still be hidden for this render when browser storage is unavailable.
  }
}

function renderShell(content) {
  editorImageResizeCleanup?.();
  editorImageResizeCleanup = null;
  revokeDriveObjectUrls();
  const surgeriesActive = /^#\/surger/.test(location.hash || "");
  const antibodiesActive = /^#\/(ihc-if|antibody)(\/|$)/.test(location.hash || "");
  const terminationReminders = terminationReminderItems();
  document.title = antibodiesActive ? `IHC/IF | ${term("appName")}` : surgeriesActive ? `Surgeries | ${term("appName")}` : term("appName");
  app.innerHTML = `
    <header class="topbar">
      <div class="brand-navigation">
        <a class="brand" href="#/" aria-label="${escapeHtml(term("appName"))} home">
          <span class="brand-mark" aria-hidden="true"></span>
          <span class="brand-name">${escapeHtml(term("appName"))}</span>
        </a>
        <nav class="primary-navigation" aria-label="Primary navigation">
          <a class="primary-nav-link ${surgeriesActive || antibodiesActive ? "" : "active"}" href="#/" ${
            surgeriesActive || antibodiesActive ? "" : 'aria-current="page"'
          }>${escapeHtml(term("notebook"))}</a>
          <a class="primary-nav-link ${surgeriesActive ? "active" : ""}" href="#/surgeries" ${
            surgeriesActive ? 'aria-current="page"' : ""
          }>Surgeries</a>
          <a class="primary-nav-link ${antibodiesActive ? "active" : ""}" href="#/ihc-if" ${
            antibodiesActive ? 'aria-current="page"' : ""
          }>IHC/IF</a>
        </nav>
      </div>
      <div class="topbar-actions">
        <span class="storage-state ${driveState.connected ? "is-connected" : ""}" role="status" aria-live="polite">
          <span class="storage-dot" aria-hidden="true"></span>
          ${escapeHtml(driveState.status)}
        </span>
        ${
          driveState.connected
            ? `<button class="btn ghost topbar-button" type="button" title="Sync notebook" aria-label="Sync notebook" data-action="drive-sync">${ICONS.refresh}<span class="action-label">Sync</span></button>`
            : ""
        }
        <button class="btn ghost topbar-button" type="button" title="Backup notebook" aria-label="Backup notebook" data-action="backup">${ICONS.backup}<span class="action-label">Backup</span></button>
        <button class="btn drive-action ${driveState.connected ? "ghost" : "primary"}" type="button" title="${
          driveState.connected ? "Drive settings" : "Connect Drive"
        }" aria-label="${driveState.connected ? "Drive settings" : "Connect Drive"}" data-action="drive-settings">${ICONS.drive}<span class="action-label">${
          driveState.connected ? "Drive settings" : "Connect Drive"
        }</span></button>
      </div>
    </header>
    <section class="connection-feedback is-active" data-editor-lease-feedback role="status" aria-live="polite" aria-atomic="true" hidden></section>
    <section class="connection-feedback" data-connection-feedback role="status" aria-live="polite" aria-atomic="true"></section>
    <section class="connection-feedback" data-config-feedback role="status" aria-live="polite"></section>
    <section class="connection-feedback" data-save-feedback role="status" aria-live="polite" aria-atomic="true" hidden></section>
    ${
      terminationReminders.length
        ? `<div class="global-alerts">${terminationReminderMarkup(terminationReminders)}</div>`
        : ""
    }
    ${content}
  `;
  app.querySelector("[data-action='drive-settings']").addEventListener("click", openDriveDialog);
  app.querySelector("[data-action='drive-sync']")?.addEventListener("click", syncDriveNow);
  app.querySelector("[data-action='backup']").addEventListener("click", openBackupDialog);
  updateConnectionUi();
  updateSaveUi();
  NotebookSync.show();
  app
    .querySelector("[data-action='dismiss-termination-reminders']")
    ?.addEventListener("click", () => {
      dismissTerminationReminders(terminationReminders);
      app.querySelector(".global-alerts")?.remove();
    });
}

function revokeDriveObjectUrls(reset = false) {
  globalThis.NotebookMedia?.clearView(reset);
  driveState.assetObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  driveState.assetObjectUrls = [];
}

function resetDriveState(status = "Local only") {
  if (automaticSync.timer !== null) window.clearTimeout(automaticSync.timer);
  automaticSync.timer = null;
  automaticSync.reconcile = false;
  automaticSync.blocked = false;
  automaticSync.failures = 0;
  connectionAttempt?.controller.abort();
  connectionAttempt = null;
  revokeDriveObjectUrls(true);
  driveState = {
    connected: false,
    connecting: false,
    syncing: false,
    error: "",
    accessToken: "",
    assetObjectUrls: [],
    recordModifiedTimes: {},
    recordRevisions: {},
    recordWriteProtocol: 0,
    status,
  };
}

function savedBackendCredential() {
  try {
    return localStorage.getItem(BACKEND_CREDENTIAL_KEY) || "";
  } catch {
    return "";
  }
}

function rememberBackendCredential(credential) {
  if (!canEditNotebook()) return;
  try {
    if (credential) localStorage.setItem(BACKEND_CREDENTIAL_KEY, credential);
    else localStorage.removeItem(BACKEND_CREDENTIAL_KEY);
  } catch {
    // Sign-in still works when the browser cannot persist a session.
  }
}

function updateConnectionUi() {
  const busy = driveState.connecting || driveState.syncing;
  const canRetry = Boolean(driveState.error && isJwtLikelyValid(savedBackendCredential()));
  const detail = driveState.error || (busy
    ? "Please wait. Your shared notebook is loading."
    : driveState.connected ? "Changes save to your shared Drive." : "Connect Drive to open the shared notebook.");
  const markup = `<span class="connection-indicator ${busy ? "is-spinning" : ""}" aria-hidden="true"></span>
    <div class="connection-copy"><strong>${escapeHtml(driveState.status)}</strong><span>${escapeHtml(detail)}</span></div>
    ${driveState.error && !busy ? `<button class="btn ghost" type="button" data-connection-retry>${canRetry ? "Retry connection" : "Sign in"}</button>` : ""}`;
  document.querySelectorAll("[data-connection-feedback]").forEach((element) => {
    element.classList.toggle("is-active", Boolean(busy || driveState.error));
    element.classList.toggle("has-error", Boolean(driveState.error));
    element.innerHTML = markup;
    element.querySelector("[data-connection-retry]")?.addEventListener("click", () => {
      if (canRetry) connectDrive(savedBackendCredential()).catch(() => {});
      else openDriveDialog();
    });
  });
  document.querySelectorAll(".storage-state").forEach((element) => {
    element.classList.toggle("is-connected", driveState.connected);
    element.innerHTML = `<span class="storage-dot" aria-hidden="true"></span>${escapeHtml(driveState.status)}`;
  });
  document.querySelectorAll("[data-action='drive-sync'], [data-action='backup']").forEach((button) => { button.disabled = busy; });
  document.querySelectorAll("[data-google-signin]").forEach((element) => { element.hidden = busy; });
  document.querySelectorAll("[data-action='save-drive-setup'], [data-action='drive-disconnect']").forEach((button) => { button.disabled = busy; });
  // Do not allow edits to race with replacement of the local Drive snapshot.
  const page = app.querySelector("main");
  if (page) {
    const blocksEditing = (busy && !connectionAttempt?.background) || surgeryUploadOperations.size > 0;
    page.inert = blocksEditing;
    page.setAttribute("aria-busy", String(blocksEditing));
  }
  updateSaveUi();
  updateEditorLeaseUi();
}

function canEditNotebook() {
  return editorLease.owned && editorLease.ready && !editorLease.requiresReload;
}

function requireEditorLease() {
  if (!canEditNotebook()) {
    const error = new Error("This tab is read-only. Enable editing in this tab before changing the notebook.");
    error.readOnlyTab = true;
    throw error;
  }
}

function updateEditorLeaseUi() {
  const readOnly = !canEditNotebook();
  document.querySelectorAll("[data-editor-lease-feedback]").forEach((element) => {
    element.hidden = !readOnly;
    element.style.display = readOnly ? "flex" : "none";
    const title = editorLease.requiresReload ? "A notebook update is available" : editorLease.busy ? "Opening editing in this tab…" : "This tab is read-only";
    const detail = editorLease.requiresReload
      ? "This tab's database connection was closed for an app update. Download any pending work before reloading."
      : !editorLease.supported
        ? "This browser cannot safely coordinate notebook tabs. Use a current browser that supports Web Locks to edit."
        : "Another notebook tab may be editing. Close it, then enable editing here to load the latest saved draft. You can still browse this device's cached records.";
    element.innerHTML = `<div class="connection-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span></div>
      ${editorLease.supported && !editorLease.requiresReload ? `<button class="btn ghost" data-enable-editing ${editorLease.busy ? "disabled" : ""}>Enable editing</button>` : ""}`;
    element.querySelector("[data-enable-editing]")?.addEventListener("click", () => enableEditingInThisTab().catch(reportLocalSaveError));
  });
  if (!readOnly) return;
  // Preserve navigation and cached browsing while preventing form mutations.
  // The same check is enforced at the mutation boundaries below.
  document.querySelectorAll("#app input, #app textarea, #app select, .dialog-backdrop input, .dialog-backdrop textarea, .dialog-backdrop select").forEach((element) => {
    if (element.matches("[data-filter], [data-navigation-filter], [data-surgery-search], [data-search], [data-surgery-sort], [data-surgery-show-deleted], [data-surgery-sort-direction], [data-show-deleted], [data-show-deleted-sections], [data-antibody-search], [data-antibody-application], [data-antibody-validated], [data-antibody-show-deleted], [data-antibody-copy-text]")) return;
    element.disabled = true;
  });
  document.querySelectorAll("#app [contenteditable]").forEach((element) => { element.contentEditable = "false"; });
  document.querySelectorAll("#app button, .dialog-backdrop button").forEach((button) => {
    if (button.matches("[data-navigation-section], [data-navigation-report], [data-row-fields], [data-config-download], [data-enable-editing], [data-action='backup'], [data-action='export-backup'], [data-action='export-full-backup'], [data-export-drafts], [data-dialog-close], [data-action='export-current'], [data-action='export-surgery'], [data-action='export-surgeries-csv'], [data-download-histology], [data-view-surgery-photo], [data-action='dismiss-termination-reminders'], [data-surgery-sort-direction], [data-copy-antibody-protocol]")) return;
    button.disabled = true;
  });
  document.querySelectorAll("[data-google-signin]").forEach((element) => { element.hidden = true; });
}

async function acquireEditorLease() {
  if (editorLease.owned) return true;
  if (typeof navigator === "undefined" || !navigator.locks?.request) {
    editorLease.supported = false;
    return false;
  }
  return new Promise((resolve) => {
    // The promise remains pending while this document owns the lease. Browser
    // teardown releases it; no clock-based lease can expire under a suspended tab.
    editorLease.request = navigator.locks.request("notebook-editor:labbook-db", { ifAvailable: true }, async (lock) => {
      if (!lock) { resolve(false); return; }
      editorLease.owned = true;
      await new Promise((release) => { editorLease.release = release; resolve(true); });
      editorLease.owned = false;
      editorLease.ready = false;
      editorLease.release = null;
    }).catch((error) => {
      editorLease.owned = false;
      editorLease.ready = false;
      console.warn("Notebook editing coordination is unavailable", error);
      resolve(false);
      updateEditorLeaseUi();
    });
  });
}

async function reloadEditorCache() {
  driveSettings = loadDriveSettings();
  taxonomy = loadTaxonomy();
  try { importedLocalOnly = localStorage.getItem("labbook-import-local-only") === "true"; } catch { importedLocalOnly = false; }
  taxonomy = NotebookSync.pendingValue() || taxonomy;
  resetDriveState(driveSettings.backendUrl ? "Drive not connected" : "Local only");
  const metadata = driveSettings.backendUrl ? await NotebookPersistence.getWorkspaceMeta(db, driveSettings.backendUrl) : {};
  driveState.recordModifiedTimes = Object.fromEntries(Object.entries(metadata).map(([id, meta]) => [id, meta.modifiedTime || ""]));
  driveState.recordRevisions = Object.fromEntries(Object.entries(metadata).filter(([, meta]) => typeof meta.revision === "string").map(([id, meta]) => [id, meta.revision]));
  await refreshPendingDrafts();
  await loadExperiments();
  activeExperiment = null;
  activeSurgery = null;
}

async function enableEditingInThisTab() {
  if (canEditNotebook()) return true;
  if (editorLease.busy || editorLease.requiresReload) return false;
  editorLease.busy = true;
  editorLease.ready = false;
  updateEditorLeaseUi();
  try {
    if (!await acquireEditorLease()) return false;
    await reloadEditorCache();
    editorLease.ready = true;
    // Rerender from the new owner's cache before any field becomes editable.
    await route();
    await tryAutoConnectBackend();
    return true;
  } finally {
    editorLease.busy = false;
    updateEditorLeaseUi();
  }
}

function recordSaveLabel(recordId) {
  if (failedLocalWrites.has(recordId)) return "Not saved — keep this tab open";
  if (localSaveOperations.size) return "Saving on this device…";
  const draft = pendingDrafts.find((item) => item.recordId === recordId);
  if (draft?.needsReview) return "Saved on this device — review needed";
  if (draft) return recordSaveQueues.has(`${driveSettings.backendUrl}\n${recordId}`)
    ? "Saved on this device — uploading to Drive…"
    : driveState.connected ? "Saved on this device — waiting for Drive" : "Saved on this device — not yet on Drive";
  return driveState.connected ? "Saved to Drive" : "Saved on this device";
}

function updateSaveUi() {
  const count = pendingDrafts.length;
  const failed = failedLocalWrites.size > 0;
  const review = pendingDrafts.some((draft) => draft.needsReview);
  const uploading = recordSaveQueues.size > 0;
  const title = failed ? "Local save failed — keep this tab open" : localSaveOperations.size
    ? "Saving on this device…" : uploading ? "Uploading saved edits to Drive…"
    : review ? "Review needed — some edits are not on Drive" : `${count} ${count === 1 ? "record is" : "records are"} waiting for Drive`;
  const detail = failed ? "Your latest edits are still in memory. Retry saving or download a recovery file before closing."
    : review ? "A Drive copy changed. Your draft is preserved on this device; review it before continuing."
    : !isJwtLikelyValid(savedBackendCredential()) ? "These edits are stored in this browser. Sign in to upload them to Drive and make them available on your other devices."
    : automaticSync.blocked ? "These edits are stored in this browser. Sync now to retry, or download a recovery file."
    : "These edits are stored in this browser. Sync retries automatically when the notebook is open and online. Wait for Saved to Drive before switching devices.";
  document.querySelectorAll("[data-save-feedback]").forEach((element) => {
    element.hidden = !failed && !count && !localSaveOperations.size;
    element.classList.toggle("is-active", !element.hidden);
    element.classList.toggle("has-error", failed || review);
    element.innerHTML = `<div class="connection-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span></div>
      ${failed ? '<button class="btn ghost" data-retry-local>Retry saving</button>' : ""}
      ${review ? '<button class="btn ghost" data-review-drafts>Review drafts</button>' : ""}
      ${count ? `<button class="btn ghost" data-sync-pending ${driveState.connecting || driveState.syncing || uploading ? "disabled" : ""}>${isJwtLikelyValid(savedBackendCredential()) ? "Sync now" : "Sign in to save"}</button>` : ""}
      ${count || failed ? '<button class="btn ghost" data-export-drafts>Download recovery file</button>' : ""}`;
    element.querySelector("[data-retry-local]")?.addEventListener("click", async () => {
      await Promise.allSettled([...failedLocalWrites.values()].map(({ record }) => stageRecordSave(record)));
      flushPendingWrites().catch(reportLocalSaveError);
    });
    element.querySelector("[data-review-drafts]")?.addEventListener("click", openDraftReview);
    element.querySelector("[data-sync-pending]")?.addEventListener("click", retryPendingSync);
    element.querySelector("[data-export-drafts]")?.addEventListener("click", exportPendingDrafts);
  });
  if (activeExperiment) setSaveState(recordSaveLabel(activeExperiment.id));
  if (activeSurgery) setSurgerySaveState(recordSaveLabel(activeSurgery.id));
  const antibodySaveState = app.querySelector("[data-antibody-save-state]");
  if (activeAntibody && antibodySaveState) antibodySaveState.textContent = recordSaveLabel(activeAntibody.id);
  updateEditorLeaseUi();
}

function downloadRecoveryFile(records) {
  const blob = new Blob([JSON.stringify({ app: DEFAULT_FIELD_LABELS.appName, version: 1, exportedAt: now(), taxonomy, records }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `znotebook-unsynced-records-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportPendingDrafts() {
  await waitForLocalSaves();
  const records = new Map(pendingDrafts.map((draft) => [draft.recordId, draft.record]));
  failedLocalWrites.forEach(({ record }) => records.set(record.id, record));
  downloadRecoveryFile([...records.values()]);
}

function openDraftReview() {
  requireEditorLease();
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `<div class="panel dialog"><h2>Preserved drafts</h2>
    <p class="dialog-copy">These drafts differ from Drive. You can save each as a separate recovered record, then compare it with the original. The original Drive record stays unchanged. Recovery downloads contain record text and media references, not a complete photo backup.</p>
    ${pendingDrafts.filter((draft) => draft.needsReview).map((draft) => `<div class="field-group"><strong>${escapeHtml(draft.record.title || "Untitled record")}</strong><span>${escapeHtml(draft.reason || "Review needed")}</span><button class="btn" data-recover-draft="${escapeHtml(draft.recordId)}">Save as a separate recovered record</button></div>`).join("")}
    <div class="dialog-actions"><button class="btn ghost" data-dialog-close>Close</button></div></div>`;
  document.body.appendChild(dialog);
  wireDialogClose(dialog);
  dialog.querySelectorAll("[data-recover-draft]").forEach((button) => button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (!await waitForLocalSaves()) throw new Error("Retry the failed local save first.");
      const draft = (await NotebookPersistence.getDrafts(db, driveSettings.backendUrl)).find((item) => item.recordId === button.dataset.recoverDraft);
      if (!draft) return;
      const copy = { ...draft.record, id: uid(), title: `${draft.record.title || "Untitled record"} (recovered copy)`, createdAt: now(), updatedAt: now() };
      await stageRecordSave(copy);
      // Retire only the revision we copied, and only after the copy is durable.
      const newer = await NotebookPersistence.retireDraft(db, { key: draft.key, revision: draft.revision });
      if (!newer) {
        delete driveState.recordModifiedTimes[draft.recordId];
        delete driveState.recordRevisions[draft.recordId];
        await loadExperiments();
      }
      await refreshPendingDrafts();
      await flushRecordDraft(copy.id);
      dialog.remove();
      if (driveState.connected) await syncDriveNow();
      location.hash = `#/record/${copy.id}`;
    } catch (error) {
      reportLocalSaveError(error);
      window.alert(error.message || String(error));
    } finally {
      button.disabled = false;
    }
  }));
}

function wireDialogClose(dialog, onClose = () => {}) {
  const close = () => {
    onClose();
    dialog.remove();
  };
  dialog.querySelectorAll("[data-dialog-close]").forEach((button) => {
    button.addEventListener("click", close);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
}

function openDriveDialog() {
  requireEditorLease();
  if (document.querySelector("[data-drive-dialog]")) return;
  warmBackend();
  const hasHostedConfig = Boolean(driveSettings.configuredByHost);
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <div class="panel dialog" data-drive-dialog>
      <h2>Notebook backend</h2>
      <p class="dialog-copy">${
        hasHostedConfig
          ? "Sign in with an allowed Google account. The private backend handles Drive storage."
          : "Add the backend setup values, then sign in with an allowed Google account."
      }</p>
      ${
        hasHostedConfig
          ? `<div class="config-summary">
              <strong>Configured by this site</strong>
              <span>Backend: ${escapeHtml(driveSettings.backendUrl || "Not set yet")}</span>
              <button class="btn ghost" type="button" data-action="show-drive-fields">Edit setup</button>
            </div>`
          : ""
      }
      <div class="field-group ${hasHostedConfig ? "hidden" : ""}" data-drive-advanced>
        <label class="field-label" for="driveClientId">Google OAuth Client ID</label>
        <input id="driveClientId" class="field" name="clientId" value="${escapeHtml(
          driveSettings.clientId,
        )}" placeholder="1234567890-abc.apps.googleusercontent.com" />
      </div>
      <div class="field-group ${hasHostedConfig ? "hidden" : ""}" data-drive-advanced>
        <label class="field-label" for="driveBackendUrl">Cloud Run backend URL</label>
        <input id="driveBackendUrl" class="field" name="backendUrl" value="${escapeHtml(
          driveSettings.backendUrl,
        )}" placeholder="https://znotebook-api-abc-uc.a.run.app" />
      </div>
      <div class="field-group">
        <label class="field-label">Google sign-in</label>
        <div data-google-signin></div>
      </div>
      <section class="connection-feedback dialog-connection" data-connection-feedback role="status" aria-live="polite" aria-atomic="true"></section>
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn ghost" type="button" data-action="save-drive-setup">Save setup</button>
        ${
          driveState.connected
            ? `<button class="btn ghost" type="button" data-action="drive-disconnect">Disconnect</button>`
            : ""
        }
      </div>
    </div>
  `;

  document.body.appendChild(dialog);
  wireDialogClose(dialog);
  dialog.querySelector("[data-action='show-drive-fields']")?.addEventListener("click", () => {
    dialog.querySelectorAll("[data-drive-advanced]").forEach((field) => {
      field.classList.remove("hidden");
    });
    dialog.querySelector("[data-action='show-drive-fields']").classList.add("hidden");
  });
  dialog.querySelector("[data-action='save-drive-setup']").addEventListener("click", async () => {
    const clientId = dialog.querySelector("#driveClientId")?.value.trim() || driveSettings.clientId;
    const backendUrl =
      dialog.querySelector("#driveBackendUrl")?.value.trim() || driveSettings.backendUrl;
    if (!clientId || !backendUrl) {
      window.alert("Add both the Google Client ID and Cloud Run backend URL.");
      return;
    }
    if (clientId !== driveSettings.clientId || backendUrl !== driveSettings.backendUrl) {
      if (!await waitForLocalSaves()) return;
      await refreshPendingDrafts();
      if (hasPendingConfig() || pendingDrafts.length || recordSaveQueues.size) {
        window.alert("Finish saving or recovering the pending drafts before changing the backend.");
        return;
      }
      rememberBackendCredential("");
      resetDriveState();
    }
    saveDriveSettings({ clientId, backendUrl });
    dialog.remove();
    openDriveDialog();
  });
  dialog.querySelector("[data-action='drive-disconnect']")?.addEventListener("click", async () => {
    rememberBackendCredential("");
    resetDriveState();
    dialog.remove();
    await route();
  });

  renderBackendSignIn(dialog.querySelector("[data-google-signin]"), dialog);
  updateConnectionUi();
}

function openBackupDialog() {
  NotebookBackup.openDialog();
}

async function exportNotebookBackup() {
  return NotebookBackup.exportJson();
}

async function importNotebookBackup(file) {
  requireEditorLease();
  return NotebookBackup.restore(file);
}

function normalizeBackupRecords(records, availableSections = sections()) {
  // Preserve unrecognized IDs so they can be recovered in Unassigned.

  return records
    .filter((record) => record && typeof record === "object")
    .map((record) => {
      if (isSurgeryRecord(record)) return normalizeSurgeryRecord(record);
      if (isAntibodyRecord(record)) return normalizeAntibodyRecord(record);
      const timestamp = now();
      const customFields =
        record.customFields && typeof record.customFields === "object"
          ? Object.fromEntries(
              Object.entries(record.customFields).map(([key, value]) => [
                String(key),
                String(value ?? ""),
              ]),
            )
          : {};

      const normalized = {
        id: String(record.id || uid()),
        recordType: "notebook",
        sectionId: String(record.sectionId || DEFAULT_SECTION_ID),
        ...recordLinks(record),
        title: String(record.title || "Untitled record"),
        startDate: String(record.startDate || today()),
        status: String(record.status || "planned"),
        outcome: String(record.outcome || "pending"),
        labels: Array.isArray(record.labels) ? record.labels.map((label) => String(label)) : [],
        summary: String(record.summary || ""),
        customFields,
        content: sanitizeHtml(record.content || "<p></p>"),
        createdAt: String(record.createdAt || timestamp),
        updatedAt: String(record.updatedAt || timestamp),
      };
      if (record.deletedAt) normalized.deletedAt = String(record.deletedAt);
      return normalized;
    });
}

function loadGoogleIdentityScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleIdentityPromise) return googleIdentityPromise;
  googleIdentityPromise = new Promise((resolve, reject) => {
    document.querySelector("script[data-google-identity]")?.remove();
    const script = document.createElement("script");
    const timer = window.setTimeout(() => fail(), 15000);
    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error("Google sign-in could not load. Check your connection and retry."));
    };
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = "true";
    script.onload = () => {
      if (!window.google?.accounts?.id) { fail(); return; }
      window.clearTimeout(timer);
      resolve();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error) => {
    googleIdentityPromise = null;
    throw error;
  });
  return googleIdentityPromise;
}

function warmBackend() {
  if (!driveSettings.backendUrl) return;
  if (backendWarmup?.url === driveSettings.backendUrl && Date.now() - backendWarmup.startedAt < 60000) return;
  backendWarmup = { url: driveSettings.backendUrl, startedAt: Date.now() };
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  // Overlap a possible service cold start with the Google account chooser.
  fetch(`${driveSettings.backendUrl}/health`, { signal: controller.signal, cache: "no-store" })
    .catch(() => {})
    .finally(() => window.clearTimeout(timer));
}

async function renderBackendSignIn(container, dialog) {
  if (!container) return;
  if (!driveSettings.clientId || !driveSettings.backendUrl) {
    container.innerHTML = `<p class="dialog-copy">Add the Google Client ID and Cloud Run backend URL first.</p>`;
    return;
  }

  try {
    container.textContent = "Loading Google sign-in…";
    await loadGoogleIdentityScript();
    if (!container.isConnected) return;
    container.textContent = "";
    google.accounts.id.initialize({
      client_id: driveSettings.clientId,
      callback: async (response) => {
        if (!response.credential) return;
        try {
          await connectDrive(response.credential);
          if (driveState.connected) dialog.remove();
        } catch (error) {
          console.warn("Could not connect to backend", error);
        }
      },
    });
    google.accounts.id.renderButton(container, {
      theme: "outline",
      size: "large",
      type: "standard",
      text: "signin_with",
      shape: "rectangular",
      width: 260,
    });
  } catch (error) {
    container.innerHTML = `<p class="dialog-copy">Google sign-in could not load. Check your connection.</p><button class="btn" type="button">Retry sign-in</button>`;
    container.querySelector("button").addEventListener("click", () => renderBackendSignIn(container, dialog));
    console.error(error);
  }
}

function connectDrive(credential, { background = false } = {}) {
  try { requireEditorLease(); } catch (error) { return Promise.reject(error); }
  if (!driveSettings.clientId || !driveSettings.backendUrl) {
    return Promise.reject(new Error("Backend storage is not configured yet."));
  }
  if (connectionAttempt?.credential === credential) return connectionAttempt.promise;
  if (importedLocalOnly && (background || !window.confirm("Opening Drive replaces this local restore. Download a full backup first to keep any local edits. Continue?"))) {
    return Promise.resolve(false);
  }
  connectionAttempt?.controller.abort();
  const attempt = { credential, background, controller: new AbortController(), promise: null };
  connectionAttempt = attempt;
  if (!background) { automaticSync.blocked = false; automaticSync.failures = 0; }
  rememberBackendCredential(credential);
  driveState.accessToken = credential;
  driveState.connecting = true;
  driveState.error = "";
  driveState.status = "Connecting to Drive…";
  updateConnectionUi();
  const slowTimer = window.setTimeout(() => {
    if (connectionAttempt !== attempt) return;
    driveState.status = "Still loading your notebook…";
    updateConnectionUi();
  }, 8000);
  attempt.promise = (async () => {
    try {
      if (!await waitForLocalSaves()) throw new Error("Save or download the local edits before reconnecting.");
      await Promise.allSettled([...recordSaveQueues.values()]);
      if (connectionAttempt !== attempt) return;
      await withWorkspaceLock(driveSettings.backendUrl, async () => {
        if (connectionAttempt !== attempt) return;
        const workspace = await NotebookSync.fetchSnapshot({
          signal: attempt.controller.signal,
          headers: { Authorization: `Bearer ${credential}` },
        });
        if (connectionAttempt !== attempt) return;
        driveState.status = "Opening your notebook…";
        updateConnectionUi();
        await applyWorkspaceSnapshot(workspace, { preserveEditor: background });
        automaticSync.reconcile = false;
      });
      if (connectionAttempt !== attempt) return;
      driveState.connected = true;
      importedLocalOnly = false;
      localStorage.removeItem("labbook-import-local-only");
      driveState.status = "Drive connected";
      driveState.connecting = false;
      if (!background) await route();
      await flushPendingWrites();
      document.querySelector("[data-drive-dialog]")?.closest(".dialog-backdrop")?.remove();
    } catch (error) {
      if (connectionAttempt !== attempt) return;
      handleDriveError(error, { notify: false });
      throw error;
    } finally {
      window.clearTimeout(slowTimer);
      if (connectionAttempt === attempt) {
        connectionAttempt = null;
        driveState.connecting = false;
        updateConnectionUi();
        scheduleAutomaticSync();
      }
    }
  })();
  return attempt.promise;
}

async function tryAutoConnectBackend() {
  if (!canEditNotebook()) return;
  if (importedLocalOnly) return;
  if (!driveSettings.backendUrl || !driveSettings.clientId) return;
  const credential = savedBackendCredential();
  if (!isJwtLikelyValid(credential)) return;

  try {
    await connectDrive(credential);
  } catch (error) {
    console.warn("Could not reconnect to backend", error);
    // connectDrive keeps valid credentials available for a one-click retry.
  }
}

function isJwtLikelyValid(token) {
  try {
    const payloadPart = String(token).split(".")[1] || "";
    const normalized = payloadPart.replaceAll("-", "+").replaceAll("_", "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded));
    return payload.exp && payload.exp * 1000 > Date.now() + 60000;
  } catch {
    return false;
  }
}

async function initializeDriveWorkspace() {
  return null;
}

async function loadDriveWorkspace({ background = false } = {}) {
  requireEditorLease();
  const session = driveState;
  const credential = session.accessToken;
  session.readingWorkspace = true;
  try {
    await Promise.allSettled([...recordSaveQueues.values()]);
    return await withWorkspaceLock(driveSettings.backendUrl, async () => {
      const workspace = await NotebookSync.fetchSnapshot({
        headers: { Authorization: `Bearer ${credential}` },
      });
      if (driveState !== session || !session.connected || session.accessToken !== credential) return false;
      await applyWorkspaceSnapshot(workspace, { preserveEditor: background });
      return driveState === session && session.connected && session.accessToken === credential;
    });
  } finally {
    session.readingWorkspace = false;
  }
}

async function applyWorkspaceSnapshot(workspace, { preserveEditor = false } = {}) {
  requireEditorLease();
  if (!await waitForLocalSaves()) throw new Error("Local edits could not be saved. Keep this tab open and retry the save.");
  const oldTaxonomy = taxonomy;
  const merged = await NotebookPersistence.mergeSnapshot(db, {
    backendUrl: driveSettings.backendUrl,
    records: workspace?.records,
    recordMeta: workspace?.recordMeta, syncProtocol: workspace?.syncProtocol,
    incremental: workspace?.incremental, removedRecordIds: workspace?.removedRecordIds,
    previousMeta: workspace?.previousMeta,
  });
  driveState.assetThumbnails = workspace?.assetThumbnails === true;
  driveState.recordWriteProtocol = workspace?.recordWriteProtocol === 2 ? 2 : 0;
  if (workspace && workspace.taxonomy) {
    const shared = {
      statuses: Array.isArray(workspace.taxonomy.statuses) ? workspace.taxonomy.statuses : [],
      outcomes: Array.isArray(workspace.taxonomy.outcomes) ? workspace.taxonomy.outcomes : [],
      labels: normalizeSavedLabels(workspace.taxonomy.labels),
      sections: Array.isArray(workspace.taxonomy.sections)
        ? workspace.taxonomy.sections.map(normalizeSection).filter(Boolean)
        : [defaultSection()],
    };
    taxonomy = NotebookSync.reconcile(workspace, shared);
    localStorage.setItem(TAXONOMY_KEY, JSON.stringify(taxonomy));
    NotebookSync.show();
  }

  // Capture after the async merge: navigation may have opened an older cached
  // form while it ran. Never grant that visible form a newly fetched baseline.
  const editorBaselines = [...(preserveEditor ? [activeExperiment, activeSurgery, activeAntibody] : []), antibodyEditor?.record].filter(Boolean).map((record) => ({
    id: record.id,
    record,
    modifiedTime: driveState.recordModifiedTimes[record.id],
    revision: driveState.recordRevisions[record.id],
  }));
  driveState.recordModifiedTimes = Object.fromEntries(
    Object.entries(merged.recordMeta).map(([id, meta]) => [
      id,
      String(meta.modifiedTime || ""),
    ]),
  );
  driveState.recordRevisions = Object.fromEntries(
    Object.entries(merged.recordMeta).filter(([, meta]) => typeof meta.revision === "string").map(([id, meta]) => [id, meta.revision]),
  );
  for (const baseline of editorBaselines) {
    const remote = workspace?.records?.find((record) => record.id === baseline.id);
    if (!remote || !NotebookPersistence.recordsEqual(remote, baseline.record)) {
      // Own properties with undefined values prevent fallback to newly fetched
      // metadata when this editor had no known protected baseline.
      driveState.recordModifiedTimes[baseline.id] = baseline.modifiedTime ?? "";
      driveState.recordRevisions[baseline.id] = baseline.revision;
    }
  }

  if (workspace.incremental) {
    const remove = new Set(workspace.removedRecordIds);
    if (remove.size) NotebookIndex.load(experiments.filter(item => !remove.has(item.id)));
    merged.records.forEach(cacheSavedRecord);
    if (JSON.stringify(oldTaxonomy) !== JSON.stringify(taxonomy)) NotebookIndex.reset();
  } else NotebookIndex.load(merged.records);
  await refreshPendingDrafts();
}

async function syncDriveNow() {
  if (!canEditNotebook()) return false;
  if (!driveState.connected || driveState.connecting || driveState.syncing) return;
  const session = driveState;
  const credential = session.accessToken;
  driveState.syncing = true;
  driveState.error = "";
  driveState.status = "Syncing Drive…";
  updateConnectionUi();
  try {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      const saved = await saveActiveExperiment();
      if (driveState !== session || session.accessToken !== credential) return;
      if (!saved || !driveState.connected) {
        driveState.status = "Sync paused — save your changes first";
        return;
      }
    }
    await Promise.all([...recordSaveQueues.values()]);
    if (driveState !== session || session.accessToken !== credential) return;
    if (!await loadDriveWorkspace()) return;
    await flushPendingWrites();
    if (driveState !== session || !session.connected || session.accessToken !== credential) return;
    driveState.status = hasPendingConfig() ? "Section changes waiting for Drive" : pendingDrafts.length ? (pendingDrafts.some((draft) => draft.needsReview)
      ? "Review needed — some edits are not on Drive" : "Edits waiting for Drive") : `Synced ${new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    })}`;
    await route();
  } catch (error) {
    if (driveState === session && session.accessToken === credential) handleDriveError(error);
  } finally {
    if (driveState === session) {
      driveState.syncing = false;
      updateConnectionUi();
    }
  }
}

async function driveSaveConfig() {
  requireEditorLease();
  return NotebookSync.flush();
}

async function driveSaveRecord(experiment, baseRevision, baseModifiedTime) {
  requireEditorLease();
  if (!driveState.connected) return;
  if (driveState.recordWriteProtocol !== 2) {
    throw new Error("The backend needs the simultaneous-edit protection update before this app can upload records. Your edits remain on this device.");
  }
  if (typeof baseRevision !== "string") {
    throw new Error("Reconnect before saving: this draft needs the current Drive version for conflict protection. Your edits remain on this device.");
  }
  const payload = {
    record: experiment,
    writeProtocol: 2,
    baseRevision,
    lastKnownModifiedTime: baseModifiedTime || "",
    force: false,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BACKEND_CONNECT_TIMEOUT_MS);
  try {
    return await backendRequest(`/records/${encodeURIComponent(experiment.id)}`, {
      method: "PUT",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } finally {
    clearTimeout(timer);
  }
}

async function driveDeleteRecord(id) {
  throw new Error(
    `Hard deletion is disabled for Drive records (${id}). Mark the record deleted instead.`,
  );
}

async function driveUploadAsset(recordId, file) {
  requireEditorLease();
  const form = new FormData();
  form.append("file", file, file.name || "asset");
  return backendRequest(`/records/${encodeURIComponent(recordId)}/assets`, {
    method: "POST",
    body: form,
  });
}

function driveBlobUrl(fileId) {
  return NotebookMedia.url(fileId);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

function isImageFile(file) {
  return Boolean(
    file &&
      (String(file.type || "").startsWith("image/") ||
        /\.(avif|heic|heif|jpe?g|png|webp)$/i.test(String(file.name || ""))),
  );
}

async function backendRequest(path, options = {}) {
  const response = await backendFetch(path, options);
  if (!response.ok) throw await backendError(response);
  if (response.status === 204) return null;
  return response.json();
}

function isBackendNetworkError(error) {
  return (
    error instanceof TypeError ||
    /failed to fetch|networkerror|load failed|network request failed/i.test(
      String(error?.message || ""),
    )
  );
}

function backendConnectionError(error) {
  const connectionError = new Error(
    "Could not reach the notebook service. Check your internet connection, then retry.",
  );
  connectionError.cause = error;
  connectionError.retryable = true;
  return connectionError;
}

async function backendConnectionRequest(path, options = {}) {
  const session = driveState;
  const authorization = options.headers?.Authorization || `Bearer ${session.accessToken}`;
  // Retry only reads: a failed upload/save can already have reached Drive.
  const maxAttempts = !options.method || options.method === "GET" || path === "/workspace/changes" ? 2 : 1;
  for (let index = 0; index < maxAttempts; index += 1) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    let timedOut = false;
    if (options.signal?.aborted) throw new DOMException("Connection cancelled", "AbortError");
    options.signal?.addEventListener("abort", abort, { once: true });
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, BACKEND_CONNECT_TIMEOUT_MS);
    try {
      return await backendRequest(path, { ...options, signal: controller.signal });
    } catch (error) {
      if (options.signal?.aborted) throw error;
      if (driveState !== session || `Bearer ${session.accessToken}` !== authorization) throw error;
      const transient = timedOut || isBackendNetworkError(error) || [429, 502, 503, 504].includes(error.status);
      if (!transient || index === maxAttempts - 1) {
        if (timedOut) {
          const timeoutError = new Error("The notebook service took too long to respond. Retry connection; you do not need to sign in again.");
          timeoutError.retryable = true;
          throw timeoutError;
        }
        if (isBackendNetworkError(error)) throw backendConnectionError(error);
        throw error;
      }
    } finally {
      window.clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
    }
    if (driveState === session && `Bearer ${session.accessToken}` === authorization) {
      driveState.status = "Retrying connection…";
      updateConnectionUi();
    }
    await new Promise((resolve) => window.setTimeout(resolve, BACKEND_CONNECT_RETRY_DELAY_MS));
  }
}

async function backendFetch(path, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  if (!["GET", "HEAD"].includes(method) || path === "/workspace") requireEditorLease();
  if (!driveSettings.backendUrl) throw new Error("Cloud Run backend URL is not configured.");
  return fetch(`${driveSettings.backendUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${driveState.accessToken}`,
      ...(options.headers || {}),
    },
  });
}

async function backendError(response) {
  let message = `Notebook backend request failed with ${response.status}`;
  try {
    const body = await response.json();
    if (body && body.error) message = body.error;
  } catch {
    const text = await response.text().catch(() => "");
    if (text) message = text;
  }

  const error = new Error(message);
  error.status = response.status;
  return error;
}

function handleDriveError(error, { notify = true } = {}) {
  console.error(error);
  const transient = isBackendNetworkError(error) || error.name === "AbortError" || [408, 429, 500, 502, 503, 504].includes(error.status) || error.retryable === true;
  automaticSync.blocked = !transient;
  if (transient) {
    automaticSync.reconcile = true;
    automaticSync.failures += 1;
  }
  if (error.status === 401 || error.status === 403) {
    rememberBackendCredential("");
  }
  driveState.connected = false;
  driveState.connecting = false;
  driveState.accessToken = "";
  driveState.status = error.status === 401 ? "Sign-in expired" : error.status === 403 ? "Account not allowed" : "Connection interrupted";
  driveState.error = error.message || String(error);
  updateConnectionUi();
  scheduleAutomaticSync();
  if (notify) window.alert(driveState.error);
}

function createDriveConflictError(message) {
  const error = new Error(message);
  error.driveConflict = true;
  return error;
}

function isDriveConflictError(error) {
  return Boolean(error && error.driveConflict);
}

function runCommand(command, value = null) {
  const editor = app.querySelector("[data-editor]");
  editor.focus();
  document.execCommand(command, false, value);
  activeExperiment.content = editor.innerHTML;
  scheduleSave();
}

function insertMedia(input) {
  return NotebookMedia.insert(input);
}

function addLabel() {
  const input = app.querySelector("[data-label-input]");
  const value = input.value.trim();
  if (!value) return;

  const labels = new Set(activeExperiment.labels || []);
  labels.add(value);
  activeExperiment.labels = [...labels].sort((a, b) => a.localeCompare(b));
  input.value = "";
  renderLabelArea();
  scheduleSave();
}

function bindRemoveLabelButtons() {
  app.querySelectorAll("[data-label-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      activeExperiment.labels = (activeExperiment.labels || []).filter(
        (label) => label !== button.dataset.labelRemove,
      );
      renderLabelArea();
      scheduleSave();
    });
  });
}

function renderLabelArea() {
  const area = app.querySelector("[data-labels]");
  if (!area) return;
  area.innerHTML = renderLabels(activeExperiment.labels || [], true);
  bindRemoveLabelButtons();
}

function setSaveState(label) {
  const state = app.querySelector("[data-save-state]");
  if (state) state.textContent = label;
}

function scheduleSave() {
  if (!activeExperiment) return;
  activeExperiment.updatedAt = now();
  activeExperiment.content = prepareContentForSave(activeExperiment.content || "");
  stageRecordSave(activeExperiment).catch(reportLocalSaveError);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushPendingWrites().catch(reportLocalSaveError);
  }, 350);
}

async function saveActiveExperiment() {
  clearTimeout(saveTimer);
  saveTimer = null;
  return flushPendingWrites();
}

function reportLocalSaveError(error) {
  console.error("Could not persist notebook changes", error);
  updateSaveUi();
}

function openNewRecordDialog(sectionId) {
  const section = sectionById(sectionId);
  const draft = {
    status: DEFAULT_RECORD_STATUS,
    outcome: DEFAULT_RECORD_OUTCOME,
    customFields: {},
  };
  const dialog = document.createElement("div");
  dialog.className = "dialog-backdrop";
  dialog.innerHTML = `
    <form class="panel dialog" data-new-form>
      <h2>New ${escapeHtml(section.name)}</h2>
      <div class="field-group">
        <label class="field-label" for="newTitle">${escapeHtml(term("title"))}</label>
        <input id="newTitle" class="field" name="title" required placeholder="${escapeHtml(
          section.name,
        )}" />
      </div>
      ${renderColumnInputs(section, draft, "data-new-column")}
      ${NotebookNavigation.fields()}
      <div class="dialog-actions">
        <button class="btn ghost" type="button" data-dialog-close>Cancel</button>
        <button class="btn primary" type="submit">Create</button>
      </div>
    </form>
  `;

  document.body.appendChild(dialog);
  const form = dialog.querySelector("[data-new-form]");
  NotebookNavigation.bindFields(form);
  dialog.querySelector("#newTitle").focus();
  bindTaxonomyAddButtons(dialog);
  wireDialogClose(dialog);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const experiment = createExperiment(section, {
      title: data.get("title").trim(),
      startDate: data.get("startDate") || today(),
      status: data.get("status") || DEFAULT_RECORD_STATUS,
      outcome: data.get("outcome") || DEFAULT_RECORD_OUTCOME,
      labels: collectLabelString(dialog),
      customFields: collectCustomFields(dialog, "data-new-column"),
    });
    NotebookNavigation.applyFields(form, experiment);
    await saveExperimentRecord(experiment);
    await loadExperiments();
    dialog.remove();
    location.hash = `#/record/${experiment.id}`;
  });
}

function collectCustomFields(root, attributeName) {
  const values = {};
  root.querySelectorAll(`[${attributeName}]`).forEach((input) => {
    values[input.getAttribute(attributeName)] = input.value;
  });
  return values;
}

function collectLabelString(root) {
  const input = root.querySelector("[data-label-input]");
  if (!input) return [];
  return input.value
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);
}

async function seedIfEmpty() {
  if (!canEditNotebook()) return;
  if (driveSettings.backendUrl || importedLocalOnly) return;
  const existing = await getAllExperiments();
  if (existing.some((record) => !isSurgeryRecord(record))) return;

  const section = sectionById(DEFAULT_SECTION_ID);
  await putExperiment(
    createExperiment(section, {
      title: "Example record: Sorting paper shapes",
      startDate: today(),
      status: "in-progress",
      outcome: "pending",
      labels: ["example", "sorting"],
      summary: "A fictional example of recording a count by shape.",
      content:
        "<h2>Aim</h2><p>Count the circles and squares in a set of paper cutouts.</p><h2>Method</h2><ul><li>Sort the cutouts by shape.</li><li>Count each group.</li></ul><h2>Observations</h2><p>The example set contains three circles and two squares.</p>",
    }),
  );
}

async function route() {
  // Rich text, photos and slides share this guard. Keep the originating editor until the local save starts.
  while (surgeryUploadOperations.size) await Promise.allSettled([...surgeryUploadOperations]);
  if (!await waitForLocalSaves()) {
    if (renderedHash && location.hash !== renderedHash) location.hash = renderedHash;
    updateSaveUi();
    return;
  }
  renderedHash = location.hash || "#/";
  activeAntibody = null;
  const hash = location.hash || "#/";
  if (hash.startsWith("#/antibody/")) {
    await renderAntibodyDetailPage(hash.replace("#/antibody/", ""));
    return;
  }
  if (hash === "#/ihc-if") {
    renderAntibodiesPage();
    return;
  }
  if (hash.startsWith("#/surgery/")) {
    await renderSurgeryDetailPage(hash.replace("#/surgery/", ""));
    return;
  }
  if (hash === "#/surgeries/collected") {
    renderSurgeriesPage("collected");
    return;
  }
  if (hash === "#/surgeries") {
    renderSurgeriesPage("active");
    return;
  }
  if (hash.startsWith("#/record/")) {
    await renderDetailPage(hash.replace("#/record/", ""));
    return;
  }
  if (hash.startsWith("#/experiment/")) {
    await renderDetailPage(hash.replace("#/experiment/", ""));
    return;
  }
  renderListPage();
}

async function init() {
  await acquireEditorLease();
  db = await openDb();
  await reloadEditorCache();
  editorLease.ready = editorLease.owned;
  if (canEditNotebook() && !importedLocalOnly && driveSettings.clientId && driveSettings.backendUrl) {
    warmBackend();
    loadGoogleIdentityScript().catch(() => {});
  }
  if (!experiments.length && !importedLocalOnly && !driveSettings.backendUrl) {
    await seedIfEmpty();
    await loadExperiments();
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("pointerdown", event => {
    const menu = app.querySelector(".zn-menu[open]");
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
  window.addEventListener("beforeunload", (event) => {
    if (surgeryUploadOperations.size || localSaveOperations.size || failedLocalWrites.size || pendingDrafts.length || hasPendingConfig() || antibodyEditor?.dirty) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && canEditNotebook()) flushPendingWrites().catch(reportLocalSaveError);
    else scheduleAutomaticSync({ immediate: true });
  });
  window.addEventListener("online", () => scheduleAutomaticSync({ immediate: true }));
  window.addEventListener("pageshow", () => scheduleAutomaticSync({ immediate: true }));
  await route();
  await tryAutoConnectBackend();
}

init().catch((error) => {
  console.error(error);
  app.innerHTML = `
    <main class="page">
      <section class="panel empty">
        <div>
          <strong>${escapeHtml(term("appName"))} could not start.</strong>
          <span>${escapeHtml(error.message || String(error))}</span>
        </div>
      </section>
    </main>
  `;
});
