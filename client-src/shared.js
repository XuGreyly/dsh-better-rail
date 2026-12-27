/**
 * Shared client layer: configuration store, Host API access, Lucide body
 * cache, locale registration, icon rendering, and recent-list derivation.
 * This file is a function body (see scripts/build-client.mjs).
 */

const API = "/api/dsh-better-rail";
const NS = "dsh-better-rail";
const TRUST_HEADER = "x-dsh-better-rail";
const RECENT_PAGE_STEP = 20;

const CORE_ICONS = [
  "folder",
  "message-square",
  "chevron-right",
  "chevron-down",
  "settings",
  "search",
  "x",
  "rotate-ccw",
  "clock",
  "palette",
  "sliders-horizontal",
  "check",
  "sparkles",
  "rocket",
  "terminal",
];

/** Appearance defaults for the Recent-row icons (kept in sync with the Host). */
const RECENT_ICON_DEFAULTS = {
  iconSize: 10,
  iconStrokeWidth: 2.75,
  iconOpacity: 0.6,
  iconSaturation: 1,
  iconBrightness: 1,
};

/** One-click tone presets mirroring the AGY original. */
const RECENT_TONE_PRESETS = [
  {
    id: "default",
    labelKey: "recent.preset.default",
    iconOpacity: 0.6,
    iconSaturation: 1,
    iconBrightness: 1,
  },
  {
    id: "soft",
    labelKey: "recent.preset.soft",
    iconOpacity: 0.65,
    iconSaturation: 0.45,
    iconBrightness: 0.95,
  },
  {
    id: "mono",
    labelKey: "recent.preset.mono",
    iconOpacity: 0.55,
    iconSaturation: 0,
    iconBrightness: 1,
  },
  {
    id: "vivid",
    labelKey: "recent.preset.vivid",
    iconOpacity: 0.9,
    iconSaturation: 1.3,
    iconBrightness: 1.05,
  },
];

/** Fallback palette shown in the settings preview when few projects are styled. */
const PREVIEW_FALLBACK_SAMPLES = [
  { icon: "rocket", color: "#3b82f6" },
  { icon: "terminal", color: "#22c55e" },
  { icon: "sparkles", color: "#f97316" },
  { icon: "folder", color: "#a855f7" },
  { icon: "message-square", color: "" },
];

function approxEqual(a, b, eps) {
  const delta = typeof eps === "number" && eps > 0 ? eps : 0.005;
  return Math.abs(Number(a) - Number(b)) <= delta;
}

function defaultConfig() {
  return {
    version: 1,
    projects: {},
    projectIcon: {
      enabled: true,
      size: 16,
      strokeWidth: 2.25,
      replaceDefaultIcon: true,
      defaultIcon: "folder",
    },
    workspaces: {
      collapsed: false,
    },
    recent: {
      enabled: true,
      collapsed: false,
      limit: 50,
      showIcon: false,
      iconOpacity: 0.6,
      iconSaturation: 1,
      iconBrightness: 1,
      iconSize: 10,
      iconStrokeWidth: 2.75,
      textColor: null,
    },
  };
}

function clampNumber(value, min, max, fallback, step) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  let clamped = Math.min(max, Math.max(min, num));
  if (typeof step === "number" && step > 0) {
    clamped = Math.round(clamped / step) * step;
    clamped = Number(clamped.toFixed(4));
  }
  return clamped;
}

function normalizeHexColor(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (/^#([0-9a-f]{6})$/i.test(trimmed)) return trimmed.toLowerCase();
  const short = /^#([0-9a-f]{3})$/i.exec(trimmed);
  if (!short) return null;
  const hex = short[1].toLowerCase();
  return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
}

function normalizeIconName(raw) {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().toLowerCase();
  if (!clean || clean.length > 64) return null;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean) ? clean : null;
}

function normalizeEntry(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const icon = normalizeIconName(raw.icon);
  const color = normalizeHexColor(raw.color);
  if (!icon && !color) return null;
  const out = {};
  if (icon) out.icon = icon;
  if (color) out.color = color;
  return out;
}

function normalizeConfig(raw) {
  const base = defaultConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  const projects = {};
  if (raw.projects && typeof raw.projects === "object" && !Array.isArray(raw.projects)) {
    for (const [key, entry] of Object.entries(raw.projects)) {
      const cleanKey = typeof key === "string" ? key.trim() : "";
      if (!cleanKey || cleanKey.length > 256) continue;
      const clean = normalizeEntry(entry);
      if (clean) projects[cleanKey] = clean;
    }
  }

  const rawIcon = raw.projectIcon && typeof raw.projectIcon === "object" ? raw.projectIcon : {};
  const projectIcon = {
    enabled: typeof rawIcon.enabled === "boolean" ? rawIcon.enabled : base.projectIcon.enabled,
    size: clampNumber(rawIcon.size, 10, 24, base.projectIcon.size, 1),
    strokeWidth: clampNumber(rawIcon.strokeWidth, 0.75, 3, base.projectIcon.strokeWidth, 0.25),
    replaceDefaultIcon:
      typeof rawIcon.replaceDefaultIcon === "boolean"
        ? rawIcon.replaceDefaultIcon
        : base.projectIcon.replaceDefaultIcon,
    defaultIcon: normalizeIconName(rawIcon.defaultIcon) || base.projectIcon.defaultIcon,
  };

  const rawWorkspaces = raw.workspaces && typeof raw.workspaces === "object" ? raw.workspaces : {};
  const workspaces = {
    collapsed: typeof rawWorkspaces.collapsed === "boolean" ? rawWorkspaces.collapsed : base.workspaces.collapsed,
  };

  const rawRecent = raw.recent && typeof raw.recent === "object" ? raw.recent : {};
  const recent = {
    enabled: typeof rawRecent.enabled === "boolean" ? rawRecent.enabled : base.recent.enabled,
    collapsed: typeof rawRecent.collapsed === "boolean" ? rawRecent.collapsed : base.recent.collapsed,
    limit: clampNumber(rawRecent.limit, 1, 100, base.recent.limit, 1),
    showIcon: typeof rawRecent.showIcon === "boolean" ? rawRecent.showIcon : base.recent.showIcon,
    iconOpacity: clampNumber(rawRecent.iconOpacity, 0.1, 1, base.recent.iconOpacity, 0.05),
    iconSaturation: clampNumber(rawRecent.iconSaturation, 0, 2, base.recent.iconSaturation, 0.05),
    iconBrightness: clampNumber(rawRecent.iconBrightness, 0.2, 2, base.recent.iconBrightness, 0.05),
    iconSize: clampNumber(rawRecent.iconSize, 8, 20, base.recent.iconSize, 1),
    iconStrokeWidth: clampNumber(
      rawRecent.iconStrokeWidth,
      0.75,
      3,
      base.recent.iconStrokeWidth,
      0.25,
    ),
    textColor: normalizeHexColor(rawRecent.textColor) || null,
  };

  return { version: 1, projects, projectIcon, workspaces, recent };
}

/**
 * CSS filter for the Recent-row icons. Saturation and brightness are applied
 * together so a single `filter` declaration covers both sliders.
 */
function iconFilter(saturation, brightness) {
  const sat = clampNumber(saturation, 0, 2, 1, 0.05);
  const bri = clampNumber(brightness, 0.2, 2, 1, 0.05);
  if (approxEqual(sat, 1) && approxEqual(bri, 1)) return undefined;
  return `saturate(${sat}) brightness(${bri})`;
}

/** Up to five styled samples (configured projects first, then a fixed palette). */
function collectPreviewSamples(config) {
  const defaultIcon = (config && config.projectIcon && config.projectIcon.defaultIcon) || "folder";
  const projects = config && config.projects && typeof config.projects === "object"
    ? Object.values(config.projects)
    : [];
  const samples = [];
  const seen = new Set();
  const push = (icon, color) => {
    const key = `${icon}|${color}`;
    if (seen.has(key)) return;
    seen.add(key);
    samples.push({ icon, color });
  };

  for (const entry of projects) {
    if (!entry || samples.length >= 4) break;
    push(entry.icon || defaultIcon, entry.color || "");
  }
  for (const fallback of PREVIEW_FALLBACK_SAMPLES) {
    if (samples.length >= 5) break;
    if (samples.length === 4 && samples.every((sample) => sample.color)) {
      push("message-square", "");
      break;
    }
    push(fallback.icon, fallback.color);
  }
  return samples;
}

function sanitizeBody(body) {
  if (typeof body !== "string" || !body) return "";
  if (/<script|<style|<foreignobject|on[a-z]+\s*=|javascript:/i.test(body)) return "";
  return body;
}

/* ------------------------------------------------------------------ */
/* store                                                              */
/* ------------------------------------------------------------------ */

let state = {
  loaded: false,
  error: null,
  config: defaultConfig(),
  bodies: {},
  totalIcons: 0,
  mtime: 0,
  dialog: { open: false, tab: "project", workspaceId: null },
};
const listeners = new Set();
let localeT = null;

function getState() {
  return state;
}

function setState(patch) {
  state = { ...state, ...patch };
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (error) {
      console.warn("[dsh-better-rail] store listener failed", error);
    }
  }
}

function subscribe(listener) {
  listeners.add(listener);
  return function unsubscribe() {
    listeners.delete(listener);
  };
}

function useRailState() {
  return React.useSyncExternalStore(subscribe, getState, getState);
}

function isZh() {
  try {
    const lang = String(document.documentElement.lang || navigator.language || "zh").toLowerCase();
    return lang.startsWith("zh");
  } catch {
    return true;
  }
}

function t(key, params) {
  if (typeof localeT === "function") {
    try {
      const value = localeT(key, params);
      if (typeof value === "string" && value !== "" && value !== key) return value;
    } catch {
      /* fall through */
    }
  }
  const table = isZh() ? DICT.zh : DICT.en;
  const fallback = table && typeof table[key] === "string" ? table[key] : DICT.en[key];
  let value = typeof fallback === "string" ? fallback : key;
  if (params && typeof params === "object") {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}

function registerLocale(ctx) {
  if (!ctx || !ctx.locale) return;
  try {
    ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en });
  } catch (error) {
    console.warn("[dsh-better-rail] locale registration failed", error);
  }
  try {
    localeT = ctx.locale.bind(NS);
  } catch {
    localeT = null;
  }
}

/* ------------------------------------------------------------------ */
/* Host API                                                           */
/* ------------------------------------------------------------------ */

async function request(path, options) {
  const opts = options || {};
  const headers = { accept: "application/json" };
  if (opts.method && opts.method !== "GET") {
    headers["content-type"] = "application/json";
    headers[TRUST_HEADER] = "1";
  }
  const response = await fetch(API + path, {
    method: opts.method || "GET",
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    signal: opts.signal,
  });
  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok || (payload && payload.ok === false)) {
    const message = (payload && payload.error && payload.error.message)
      || `Request ${path} failed with HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload ? payload.value : null;
}

const lastReports = new Map();

/** Fire-and-forget client diagnostics; the Host keeps the latest events for /health. */
function reportClient(event, data) {
  try {
    const key = event + ":" + JSON.stringify(data || {});
    const now = Date.now();
    if (now - (lastReports.get(key) || 0) < 3000) return;
    lastReports.set(key, now);
    fetch(API + "/client/report", {
      method: "POST",
      headers: { "content-type": "application/json", [TRUST_HEADER]: "1" },
      body: JSON.stringify({ event, data: data || {} }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* diagnostics must never break the UI */
  }
}

function rectOf(element) {
  if (!element || typeof element.getBoundingClientRect !== "function") return null;
  const rect = element.getBoundingClientRect();
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
}

function applyStatePayload(value) {  if (!value || typeof value !== "object") return;
  const config = normalizeConfig(value.config);
  const bodies = { ...state.bodies };
  if (value.iconBodies && typeof value.iconBodies === "object") {
    for (const [name, body] of Object.entries(value.iconBodies)) {
      const safe = sanitizeBody(body);
      if (safe) bodies[name] = safe;
    }
  }
  setState({
    loaded: true,
    error: null,
    config,
    bodies,
    totalIcons: Number(value.totalIcons) || state.totalIcons,
    mtime: Number(value.mtime) || 0,
  });
}

async function loadState() {
  if (saving || dirty || saveTimer !== null) return;
  try {
    const value = await request("/state");
    if (saving || dirty || saveTimer !== null) return;
    applyStatePayload(value);
  } catch (error) {
    setState({ loaded: true, error: error && error.message ? error.message : String(error) });
  }
}

let started = false;
let lastPointer = null;
function onFocus() {
  loadState();
}
function onTrackPointer(event) {
  const x = Number(event && event.clientX);
  const y = Number(event && event.clientY);
  if (Number.isFinite(x) && Number.isFinite(y) && (x !== 0 || y !== 0)) {
    lastPointer = { x, y, at: Date.now() };
  }
}
function onVisibility() {
  if (document.visibilityState === "visible") loadState();
}
function onWindowError(event) {
  reportClient("client-error", {
    message: String((event && event.message) || "").slice(0, 300),
    source: String((event && event.filename) || "").slice(0, 200),
    line: Number(event && event.lineno) || 0,
  });
}
function onUnhandledRejection(event) {
  const reason = event && event.reason;
  reportClient("client-rejection", {
    reason: String((reason && (reason.stack || reason.message)) || reason || "").slice(0, 500),
  });
}

function start() {
  if (started) return;
  started = true;
  reportClient("client-start", {
    href: String(window.location.href || "").slice(0, 300),
    hasModuleLoader: typeof window.__ModuleLoader__ === "object",
  });
  loadState();
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("error", onWindowError);
  window.addEventListener("unhandledrejection", onUnhandledRejection);
  document.addEventListener("pointerdown", onTrackPointer, { capture: true, passive: true });
  document.addEventListener("contextmenu", onTrackPointer, { capture: true, passive: true });
}

function stop() {
  if (!started) return;
  started = false;
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  window.removeEventListener("focus", onFocus);
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("error", onWindowError);
  window.removeEventListener("unhandledrejection", onUnhandledRejection);
  document.removeEventListener("pointerdown", onTrackPointer, true);
  document.removeEventListener("contextmenu", onTrackPointer, true);
  lastPointer = null;
  const style = document.getElementById("dbr-styles");
  if (style) style.remove();
}

/* save queue: whole-section snapshots, debounced */

let saveTimer = null;
let saving = false;
let dirty = false;

function queueSave() {
  dirty = true;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    flushSave();
  }, 180);
}

async function flushSave() {
  if (saving) return;
  saving = true;
  dirty = false;
  const snapshot = state.config;
  try {
    const value = await request("/config", {
      method: "PUT",
      body: {
        projects: snapshot.projects,
        projectIcon: snapshot.projectIcon,
        workspaces: snapshot.workspaces,
        recent: snapshot.recent,
      },
    });
    if (value) {
      const bodies = { ...state.bodies };
      if (value.iconBodies && typeof value.iconBodies === "object") {
        for (const [name, body] of Object.entries(value.iconBodies)) {
          const safe = sanitizeBody(body);
          if (safe) bodies[name] = safe;
        }
      }
      if (!dirty) {
        setState({
          config: normalizeConfig(value.config),
          bodies,
          mtime: Number(value.mtime) || state.mtime,
          error: null,
          loaded: true,
        });
      }
    }
  } catch (error) {
    setState({ error: error && error.message ? error.message : String(error) });
  } finally {
    saving = false;
    if (dirty) queueSave();
  }
}

function updateConfig(mutator) {
  const draft = JSON.parse(JSON.stringify(state.config));
  const next = normalizeConfig(mutator(draft) || draft);
  if (JSON.stringify(next) === JSON.stringify(state.config)) return;
  setState({ config: next });
  queueSave();
}

function setProject(workspaceId, patch) {
  if (typeof workspaceId !== "string" || !workspaceId) return;
  updateConfig((config) => {
    const current = config.projects[workspaceId] || {};
    const merged = { ...current, ...patch };
    const clean = normalizeEntry(merged);
    if (clean) config.projects[workspaceId] = clean;
    else delete config.projects[workspaceId];
    return config;
  });
}

function setProjectIcon(patch) {
  updateConfig((config) => {
    config.projectIcon = { ...config.projectIcon, ...patch };
    return config;
  });
}

function setWorkspaces(patch) {
  updateConfig((config) => {
    config.workspaces = { ...config.workspaces, ...patch };
    return config;
  });
}

function setRecent(patch) {
  updateConfig((config) => {
    config.recent = { ...config.recent, ...patch };
    return config;
  });
}

function resetProject(workspaceId) {
  setProject(workspaceId, { icon: null, color: null });
}

/* icon bodies */

const inflightBodies = new Set();

function ensureBodies(names) {
  if (!Array.isArray(names) || names.length === 0) return;
  const missing = [];
  for (const name of names) {
    if (typeof name !== "string" || !name) continue;
    if (state.bodies[name] || inflightBodies.has(name)) continue;
    inflightBodies.add(name);
    missing.push(name);
  }
  if (missing.length === 0) return;
  request(`/icons/get?names=${encodeURIComponent(missing.join(","))}`)
    .then((value) => {
      const bodies = { ...state.bodies };
      if (value && value.icons && typeof value.icons === "object") {
        for (const [name, body] of Object.entries(value.icons)) {
          const safe = sanitizeBody(body);
          if (safe) bodies[name] = safe;
        }
      }
      setState({ bodies });
    })
    .catch(() => {})
    .finally(() => {
      for (const name of missing) inflightBodies.delete(name);
    });
}

function iconBody(name) {
  return name ? sanitizeBody(state.bodies[name]) || "" : "";
}

function searchIcons(query, offset, limit) {
  const params = new URLSearchParams({
    q: String(query || ""),
    limit: String(limit || 96),
    offset: String(offset || 0),
  });
  return request(`/icons/search?${params.toString()}`);
}

/* icon selection helpers */

function projectEntry(workspaceId) {
  if (!workspaceId) return null;
  return state.config.projects[workspaceId] || null;
}

function projectIconName(workspaceId) {
  const entry = projectEntry(workspaceId);
  if (entry && entry.icon) return entry.icon;
  if (workspaceId && state.config.projectIcon.replaceDefaultIcon) {
    return state.config.projectIcon.defaultIcon;
  }
  return null;
}

function projectColor(workspaceId) {
  const entry = projectEntry(workspaceId);
  return entry && entry.color ? entry.color : "";
}

/* dialog */

function openDialog(tab, workspaceId, anchor) {
  const current = state.dialog;
  let point = anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y)
    ? { x: anchor.x, y: anchor.y }
    : null;
  // Context-menu actions (`run()` has no event) align to the recent click.
  if (!point && lastPointer && Date.now() - lastPointer.at < 4000) {
    point = { x: lastPointer.x, y: lastPointer.y };
  }
  setState({
    dialog: {
      open: true,
      tab: tab === "recent" ? "recent" : "project",
      workspaceId: typeof workspaceId === "string" && workspaceId ? workspaceId : current.workspaceId,
      anchor: point,
      pos: null,
      size: current.size || null,
    },
  });
}

/** Gear button behavior: clicking it again closes the panel it opened. */
function toggleDialog(tab, workspaceId, anchor) {
  const nextTab = tab === "recent" ? "recent" : "project";
  if (state.dialog.open && state.dialog.tab === nextTab) {
    closeDialog();
    return;
  }
  openDialog(nextTab, workspaceId, anchor);
}

function closeDialog() {
  if (!state.dialog.open) return;
  setState({ dialog: { ...state.dialog, open: false } });
}

function setDialogTab(tab) {
  // Keep pos and size untouched: switching tabs must never move a dragged panel.
  setState({ dialog: { ...state.dialog, tab: tab === "recent" ? "recent" : "project" } });
}

function setDialogWorkspace(workspaceId) {
  setState({ dialog: { ...state.dialog, workspaceId: workspaceId || null } });
}

function setDialogPos(pos) {
  const next = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)
    ? { x: Math.round(pos.x), y: Math.round(pos.y) }
    : null;
  setState({ dialog: { ...state.dialog, pos: next } });
}

function setDialogSize(size) {
  const next = size && Number.isFinite(size.width) && Number.isFinite(size.height)
    ? { width: Math.round(size.width), height: Math.round(size.height) }
    : null;
  setState({ dialog: { ...state.dialog, size: next } });
}

/* recent derivation */

function buildRecentRows(sessions, workspaces) {
  if (!sessions || !workspaces) return [];
  const archived = new Set(workspaces.archivedSessionIds || []);
  const workspaceById = new Map();
  const workspaceOfSession = new Map();
  for (const workspace of workspaces.items || []) {
    workspaceById.set(workspace.workspaceId, workspace);
    for (const sessionId of workspace.sessionIds || []) {
      workspaceOfSession.set(sessionId, workspace.workspaceId);
    }
  }
  const rows = [];
  const ids = Array.isArray(sessions.ids) ? sessions.ids : [];
  for (const id of ids) {
    const session = sessions.byId ? sessions.byId[id] : null;
    if (!session) continue;
    if (session.blank || session.parentId || session.origin === "subagent") continue;
    if (archived.has(id)) continue;
    const workspaceId = workspaceOfSession.get(id) || null;
    const workspace = workspaceId ? workspaceById.get(workspaceId) : null;
    rows.push({
      id,
      title: session.displayTitle || session.title || id,
      updatedAt: Number(session.updatedAt) || 0,
      running: Boolean(session.running),
      workspaceId,
      workspaceTitle: workspace ? workspace.title || "" : "",
    });
  }
  rows.sort((left, right) => {
    if (right.updatedAt !== left.updatedAt) return right.updatedAt - left.updatedAt;
    return String(left.id).localeCompare(String(right.id));
  });
  return rows;
}

function computeSlice(totalAvailable, configLimit, visibleCap) {
  const maxAllowed = Math.max(1, Math.min(100, Number(configLimit) || 50));
  const cappedTotal = Math.min(Math.max(0, Number(totalAvailable) || 0), maxAllowed);
  const effectiveCap = maxAllowed > RECENT_PAGE_STEP
    ? Math.max(RECENT_PAGE_STEP, Math.min(maxAllowed, Number(visibleCap) || RECENT_PAGE_STEP))
    : maxAllowed;
  const shown = Math.min(cappedTotal, effectiveCap);
  const remaining = Math.max(0, cappedTotal - shown);
  return {
    shown,
    cappedTotal,
    remaining,
    nextStep: Math.min(RECENT_PAGE_STEP, remaining),
    hasMore: remaining > 0,
  };
}

function formatRelativeTime(timestamp, zh, nowMs) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "";
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const diffSec = Math.max(0, Math.floor((now - value) / 1000));
  if (diffSec < 60) return zh ? "刚刚" : "now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d`;
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}/${day}`;
}

/* rendering */

function injectStyles() {
  if (document.getElementById("dbr-styles")) return;
  const style = document.createElement("style");
  style.id = "dbr-styles";
  style.textContent = STYLES;
  document.head.appendChild(style);
}

function IconGlyph(props) {
  const options = props || {};
  const rail = useRailState();
  const name = options.name;
  const body = name ? sanitizeBody(rail.bodies[name]) : "";
  React.useEffect(() => {
    if (name && !body) ensureBodies([name]);
  }, [name, body]);
  if (!body) return null;
  return React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: options.size || 16,
    height: options.size || 16,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: options.strokeWidth === undefined ? 2 : options.strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    className: options.className || "dbr-icon",
    style: {
      color: options.color || undefined,
      opacity: options.opacity === undefined ? undefined : options.opacity,
      filter: options.filter || undefined,
      display: "block",
      flex: "none",
    },
    dangerouslySetInnerHTML: { __html: body },
  });
}

function RawIcon(props) {
  const options = props || {};
  const body = sanitizeBody(options.body);
  if (!body) return null;
  return React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: options.size || 18,
    height: options.size || 18,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: options.strokeWidth === undefined ? 2 : options.strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    className: "dbr-icon",
    style: { display: "block", flex: "none" },
    dangerouslySetInnerHTML: { __html: body },
  });
}

function cacheBodies(bodies) {
  if (!bodies || typeof bodies !== "object") return;
  const next = { ...state.bodies };
  let changed = false;
  for (const [name, body] of Object.entries(bodies)) {
    const safe = sanitizeBody(body);
    if (safe && next[name] !== safe) {
      next[name] = safe;
      changed = true;
    }
  }
  if (changed) setState({ bodies: next });
}

function createSvgElement(body, size, strokeWidth, color) {
  const safe = sanitizeBody(body);
  if (!safe) return null;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", String(strokeWidth));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "dbr-icon");
  if (color) svg.style.color = color;
  svg.innerHTML = safe;
  return svg;
}

return {
  API,
  NS,
  CORE_ICONS,
  RECENT_PAGE_STEP,
  RECENT_ICON_DEFAULTS,
  RECENT_TONE_PRESETS,
  approxEqual,
  iconFilter,
  collectPreviewSamples,
  defaultConfig,
  normalizeConfig,
  normalizeHexColor,
  getState,
  setState,
  subscribe,
  useRailState,
  t,
  registerLocale,
  start,
  stop,
  loadState,
  reportClient,
  rectOf,
  setProject,
  setProjectIcon,
  setWorkspaces,
  setRecent,
  resetProject,
  updateConfig,
  ensureBodies,
  iconBody,
  searchIcons,
  projectEntry,
  projectIconName,
  projectColor,
  openDialog,
  toggleDialog,
  closeDialog,
  setDialogTab,
  setDialogWorkspace,
  setDialogPos,
  setDialogSize,
  buildRecentRows,
  computeSlice,
  formatRelativeTime,
  injectStyles,
  IconGlyph,
  RawIcon,
  cacheBodies,
  createSvgElement,
  isZh,
};
