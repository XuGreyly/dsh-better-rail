/**
 * dsh-better-rail — Host half.
 *
 * Persists the plugin configuration and serves the offline Lucide catalog to
 * the Web client:
 *
 *   GET  /api/dsh-better-rail/state
 *   PUT  /api/dsh-better-rail/config
 *   GET  /api/dsh-better-rail/icons/search?q=&limit=&offset=
 *   GET  /api/dsh-better-rail/icons/get?names=a,b
 *
 * State lives in `~/.dsh/dsh-better-rail/config.json` (atomic temp-file +
 * rename writes). Every JSON response is `{ ok: true, value }` or
 * `{ ok: false, error: { code, message, hint? } }`; mutations must pass the
 * loopback + custom-header + same-origin check.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Stable HTTP API prefix used by the client half. */
export const API = '/api/dsh-better-rail';

/** Trust header required on mutating requests. */
export const TRUST_HEADER = 'x-dsh-better-rail';

/** Default install-relative catalog path. */
export const CATALOG_PATH = join(dirname(fileURLToPath(import.meta.url)), 'data', 'lucide-catalog.json');

/** Configuration schema version written by this release. */
export const CONFIG_VERSION = 1;

const MAX_BODY_BYTES = 1024 * 1024;
const MAX_PROJECT_KEY = 256;
const MAX_PROJECTS = 2000;
const HEX6_RE = /^#([0-9a-f]{6})$/i;
const HEX3_RE = /^#([0-9a-f]{3})$/i;
const ICON_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Icons the plugin chrome always needs. */
export const CORE_UI_ICONS = [
  'folder',
  'message-square',
  'chevron-right',
  'chevron-down',
  'settings',
  'search',
  'x',
  'rotate-ccw',
  'clock',
  'palette',
  'sliders-horizontal',
  'check',
  'sparkles',
  'rocket',
  'terminal',
];

/** The default (empty) persisted configuration. */
export function defaultConfig() {
  return {
    version: CONFIG_VERSION,
    projects: {},
    projectIcon: {
      enabled: true,
      size: 16,
      strokeWidth: 2.25,
      replaceDefaultIcon: true,
      defaultIcon: 'folder',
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

/** Clamp a numeric config value, optionally snapping to a step. */
export function clampNumber(value, min, max, fallback, step = null) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  let clamped = Math.min(max, Math.max(min, num));
  if (typeof step === 'number' && step > 0) {
    clamped = Math.round(clamped / step) * step;
    clamped = Number(clamped.toFixed(4));
  }
  return clamped;
}

/** Normalize a `#rgb` / `#rrggbb` color, or null. */
export function normalizeHexColor(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (HEX6_RE.test(trimmed)) return trimmed.toLowerCase();
  const short = HEX3_RE.exec(trimmed);
  if (!short) return null;
  const [r, g, b] = short[1].toLowerCase();
  return `#${r}${r}${g}${g}${b}${b}`;
}

/** Normalize one Lucide icon name, or null. */
export function normalizeIconName(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  if (!clean || clean.length > 64) return null;
  return ICON_NAME_RE.test(clean) ? clean : null;
}

/** Normalize a single project entry; null when it carries neither icon nor color. */
export function normalizeProjectEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const icon = normalizeIconName(raw.icon);
  const color = normalizeHexColor(raw.color);
  if (!icon && !color) return null;
  const out = {};
  if (icon) out.icon = icon;
  if (color) out.color = color;
  return out;
}

/** Normalize an arbitrary persisted configuration. */
export function normalizeConfig(raw) {
  const base = defaultConfig();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const projects = {};
  if (raw.projects && typeof raw.projects === 'object' && !Array.isArray(raw.projects)) {
    for (const [key, entry] of Object.entries(raw.projects)) {
      const cleanKey = typeof key === 'string' ? key.trim() : '';
      if (!cleanKey || cleanKey.length > MAX_PROJECT_KEY || Object.keys(projects).length >= MAX_PROJECTS) continue;
      const normalized = normalizeProjectEntry(entry);
      if (normalized) projects[cleanKey] = normalized;
    }
  }

  const rawProjectIcon = raw.projectIcon && typeof raw.projectIcon === 'object' ? raw.projectIcon : {};
  const projectIcon = {
    enabled:
      typeof rawProjectIcon.enabled === 'boolean'
        ? rawProjectIcon.enabled
        : base.projectIcon.enabled,
    size: clampNumber(rawProjectIcon.size, 10, 24, base.projectIcon.size, 1),
    strokeWidth: clampNumber(rawProjectIcon.strokeWidth, 0.75, 3, base.projectIcon.strokeWidth, 0.25),
    replaceDefaultIcon:
      typeof rawProjectIcon.replaceDefaultIcon === 'boolean'
        ? rawProjectIcon.replaceDefaultIcon
        : base.projectIcon.replaceDefaultIcon,
    defaultIcon: normalizeIconName(rawProjectIcon.defaultIcon) || base.projectIcon.defaultIcon,
  };

  const rawWorkspaces = raw.workspaces && typeof raw.workspaces === 'object' ? raw.workspaces : {};
  const workspaces = {
    collapsed: typeof rawWorkspaces.collapsed === 'boolean' ? rawWorkspaces.collapsed : base.workspaces.collapsed,
  };

  const rawRecent = raw.recent && typeof raw.recent === 'object' ? raw.recent : {};
  const recent = {
    enabled: typeof rawRecent.enabled === 'boolean' ? rawRecent.enabled : base.recent.enabled,
    collapsed: typeof rawRecent.collapsed === 'boolean' ? rawRecent.collapsed : base.recent.collapsed,
    limit: clampNumber(rawRecent.limit, 1, 100, base.recent.limit, 1),
    showIcon: typeof rawRecent.showIcon === 'boolean' ? rawRecent.showIcon : base.recent.showIcon,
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

  return {
    version: CONFIG_VERSION,
    projects,
    projectIcon,
    workspaces,
    recent,
  };
}

/** Merge one client patch into the current configuration. */
export function mergeConfigPatch(currentConfig, patch) {
  const current = normalizeConfig(currentConfig);
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return current;

  const next = {
    version: CONFIG_VERSION,
    projects: { ...current.projects },
    projectIcon: { ...current.projectIcon },
    workspaces: { ...current.workspaces },
    recent: { ...current.recent },
  };

  if (patch.projects && typeof patch.projects === 'object' && !Array.isArray(patch.projects)) {
    next.projects = patch.projects;
  }

  if (patch.projectPatch && typeof patch.projectPatch === 'object') {
    const key = typeof patch.projectPatch.key === 'string' ? patch.projectPatch.key.trim() : '';
    if (key) {
      const previous = next.projects[key] || {};
      const merged = { ...previous };
      if ('icon' in patch.projectPatch) merged.icon = patch.projectPatch.icon;
      if ('color' in patch.projectPatch) merged.color = patch.projectPatch.color;
      const clean = normalizeProjectEntry(merged);
      if (clean) next.projects[key] = clean;
      else delete next.projects[key];
    }
  }

  if (patch.projectIcon && typeof patch.projectIcon === 'object' && !Array.isArray(patch.projectIcon)) {
    next.projectIcon = { ...next.projectIcon, ...patch.projectIcon };
  }

  if (patch.workspaces && typeof patch.workspaces === 'object' && !Array.isArray(patch.workspaces)) {
    next.workspaces = { ...next.workspaces, ...patch.workspaces };
  }

  if (patch.recent && typeof patch.recent === 'object' && !Array.isArray(patch.recent)) {
    next.recent = { ...next.recent, ...patch.recent };
  }

  return normalizeConfig(next);
}

/** Resolve the per-user data directory. */
export function dataDirOf(config) {
  if (config !== null && typeof config === 'object' && typeof config.dataDir === 'string' && config.dataDir !== '') {
    return config.dataDir;
  }
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, 'dsh-better-rail');
}

/** Path of the persisted configuration file. */
export function configPath(dataDir) {
  return join(dataDir, 'config.json');
}

/** Directory mtime in whole milliseconds (0 when the file is absent). */
export function getConfigMtime(dataDir) {
  const file = configPath(dataDir);
  if (!existsSync(file)) return 0;
  try {
    return Math.floor(statSync(file).mtimeMs);
  } catch {
    return 0;
  }
}

/** Load and normalize the persisted configuration. */
export function loadConfig(dataDir) {
  const file = configPath(dataDir);
  if (!existsSync(file)) {
    return { config: defaultConfig(), mtime: 0, corrupted: false };
  }
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    const mtime = Math.floor(statSync(file).mtimeMs);
    return { config: normalizeConfig(parsed), mtime, corrupted: false };
  } catch (error) {
    console.warn('[dsh-better-rail] Cannot parse config; the file is left intact:', error?.message || error);
    return { config: defaultConfig(), mtime: getConfigMtime(dataDir), corrupted: true };
  }
}

/** Persist a normalized configuration atomically. */
export function saveConfig(dataDir, nextConfig) {
  const normalized = normalizeConfig(nextConfig);
  mkdirSync(dataDir, { recursive: true });
  const file = configPath(dataDir);
  const tmpFile = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmpFile, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  renameSync(tmpFile, file);
  return { config: normalized, mtime: getConfigMtime(dataDir) };
}

/** Icon names whose SVG bodies the client needs for the current configuration. */
export function collectRequiredIconNames(config) {
  const names = new Set(CORE_UI_ICONS);
  if (config?.projectIcon?.defaultIcon) names.add(config.projectIcon.defaultIcon);
  if (config?.projects && typeof config.projects === 'object') {
    for (const entry of Object.values(config.projects)) {
      if (entry?.icon) names.add(entry.icon);
    }
  }
  return [...names];
}

/** Offline Lucide catalog with the bilingual relevance search. */
export class LucideCatalog {
  constructor(catalogPath = CATALOG_PATH) {
    this.catalogPath = catalogPath;
    this.loaded = false;
    this.icons = [];
    this.byName = new Map();
    this.aliases = new Map();
    this.featuredSet = new Set();
    this.featuredList = [];
  }

  ensureLoaded() {
    if (this.loaded) return;
    const raw = JSON.parse(readFileSync(this.catalogPath, 'utf8'));
    const icons = Array.isArray(raw.icons) ? raw.icons : [];
    const featured = Array.isArray(raw.featured) ? raw.featured : [];
    const aliases = raw.aliases && typeof raw.aliases === 'object' ? raw.aliases : {};

    this.featuredSet = new Set(featured);
    this.aliases = new Map(Object.entries(aliases));

    this.icons = icons.map((item) => {
      const name = String(item.n || '');
      const zh = String(item.z || '');
      const aliasList = Array.isArray(item.a) ? item.a.map(String) : [];
      const record = {
        n: name,
        b: String(item.b || ''),
        z: zh,
        a: aliasList,
        lowerName: name.toLowerCase(),
        lowerZh: zh.toLowerCase(),
        zhWords: new Set(zh ? zh.toLowerCase().split(/\s+/).filter(Boolean) : []),
        lowerAliases: aliasList.map((value) => value.toLowerCase()),
        featured: this.featuredSet.has(name),
      };
      this.byName.set(name, record);
      return record;
    });

    this.featuredList = [];
    for (const name of featured) {
      const record = this.byName.get(name);
      if (record) this.featuredList.push(record);
    }

    this.loaded = true;
  }

  /** Number of icons in the catalog. */
  count() {
    this.ensureLoaded();
    return this.icons.length;
  }

  /** Resolve an exact name or alias to a canonical name. */
  resolveName(rawName) {
    this.ensureLoaded();
    if (typeof rawName !== 'string') return null;
    const clean = rawName.trim().toLowerCase();
    if (!clean) return null;
    if (this.byName.has(clean)) return clean;
    const target = this.aliases.get(clean);
    if (target && this.byName.has(target)) return target;
    return null;
  }

  /** SVG bodies for canonical names (missing names are skipped). */
  getIconBodies(names) {
    this.ensureLoaded();
    const out = {};
    if (!names) return out;
    for (const raw of names) {
      if (typeof raw !== 'string') continue;
      const clean = raw.trim().toLowerCase();
      if (!clean || out[clean]) continue;
      const resolved = this.resolveName(clean);
      if (!resolved) continue;
      const record = this.byName.get(resolved);
      if (!record) continue;
      out[clean] = record.b;
      if (resolved !== clean) out[resolved] = record.b;
    }
    return out;
  }

  /** Search names, Chinese keywords, aliases, and multi-word combinations. */
  search(rawQuery = '', options = {}) {
    this.ensureLoaded();
    const limit = Math.max(1, Math.min(200, Number(options.limit) || 96));
    const offset = Math.max(0, Number(options.offset) || 0);
    const query = String(rawQuery || '').trim().toLowerCase();

    if (!query) {
      const ordered = [...this.featuredList, ...this.icons.filter((record) => !record.featured)];
      return {
        total: ordered.length,
        items: ordered.slice(offset, offset + limit).map(toPublicItem),
      };
    }

    const terms = query.split(/[\s,，、/]+/).map((term) => term.trim()).filter(Boolean);
    if (terms.length === 0) return this.search('', { limit, offset });

    const scored = [];
    for (const record of this.icons) {
      let total = 0;
      let matchedAll = true;
      for (const term of terms) {
        let score = 0;
        if (record.lowerName === term) score = 120;
        else if (record.lowerAliases.includes(term)) score = 110;
        else if (record.zhWords.has(term)) score = 100;
        else if (record.lowerName.startsWith(`${term}-`) || record.lowerName.startsWith(term)) score = 85;
        else if (record.lowerAliases.some((alias) => alias.startsWith(term))) score = 80;
        else if (record.lowerZh && record.lowerZh.includes(term)) score = 70;
        else if (record.lowerName.includes(term)) score = 60;
        else if (record.lowerAliases.some((alias) => alias.includes(term))) score = 55;

        if (score === 0) {
          matchedAll = false;
          break;
        }
        total += score;
      }
      if (!matchedAll) continue;
      if (record.featured) total += 14;
      total -= Math.min(10, record.lowerName.length * 0.15);
      scored.push({ record, score: total });
    }

    scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.record.n.localeCompare(b.record.n)));
    return {
      total: scored.length,
      items: scored.slice(offset, offset + limit).map((entry) => toPublicItem(entry.record)),
    };
  }
}

function toPublicItem(record) {
  return { n: record.n, z: record.z, b: record.b };
}

/** A request error with the HTTP status and stable error code to report. */
export class HttpError extends Error {
  constructor(status, code, message, hint) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.hint = hint;
  }
}

function bad(status, code, message, hint) {
  return new HttpError(status, code, message, hint);
}

function parseUrl(request) {
  try {
    return new URL(typeof request.url === 'string' && request.url !== '' ? request.url : '/', 'http://dsh.local');
  } catch {
    throw bad(400, 'bad-request', 'Cannot parse the request URL');
  }
}

/** Loopback-only, custom-header, same-origin check for mutations. */
export function isTrustedAction(request) {
  try {
    const headers = request.headers ?? {};
    const remote = (request.socket && request.socket.remoteAddress) || '';
    const loopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
    if (!loopback) return false;
    if (headers[TRUST_HEADER] !== '1') return false;
    const site = headers['sec-fetch-site'];
    if (site !== undefined && site !== '' && site !== 'same-origin') return false;
    const host = headers.host;
    if (typeof host !== 'string' || host === '') return false;
    const origin = headers.origin;
    if (origin !== undefined && origin !== '') {
      let originHost;
      try {
        originHost = new URL(origin).host;
      } catch {
        return false;
      }
      if (originHost !== host) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Read and parse a JSON request body. */
export function readJsonBody(request, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      request.destroy?.();
      reject(error);
    };
    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        fail(bad(413, 'body-too-large', 'The request body is too large'));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text === '') {
        resolve({});
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        reject(bad(400, 'bad-json', 'The request body is not valid JSON'));
        return;
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(bad(400, 'bad-json', 'The request body must be a JSON object'));
        return;
      }
      resolve(parsed);
    });
    request.on('error', (error) => fail(error));
  });
}

function sendJson(response, statusCode, value, head = false) {
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  if (head) response.end();
  else response.end(body);
}

/** Build the Host service: persisted state, catalog, and route handlers. */
export function createService(options = {}) {
  const dataDir = dataDirOf(options.config);
  const logger = options.logger ?? null;
  const catalog = options.catalog || new LucideCatalog(options.catalogPath || CATALOG_PATH);

  function statePayload(config, mtime, corrupted = false) {
    const iconNames = collectRequiredIconNames(config);
    return {
      config,
      mtime,
      corrupted,
      iconBodies: catalog.getIconBodies(iconNames),
      totalIcons: catalog.count(),
    };
  }

  /** Client diagnostics: latest heartbeat, render report, and recent events. */
  const clientEvents = [];

  const handlers = {
    async state() {
      const { config, mtime, corrupted } = loadConfig(dataDir);
      return statePayload(config, mtime, corrupted);
    },
    async health() {
      const { config } = loadConfig(dataDir);
      return {
        plugin: 'dsh-better-rail',
        version: '0.3.1',
        dataDir,
        totalIcons: catalog.count(),
        configuredProjects: Object.keys(config.projects).length,
        client: clientEvents.length > 0 ? clientEvents[clientEvents.length - 1] : null,
        clientEvents: clientEvents.slice(-20),
      };
    },
    async clientReport({ request }) {
      const body = await readJsonBody(request, 64 * 1024);
      const event = typeof body.event === 'string' ? body.event.trim().slice(0, 64) : '';
      if (!event) throw bad(400, 'bad-event', 'The report needs an event name');
      const data = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : {};
      const report = { at: new Date().toISOString(), event, data };
      clientEvents.push(report);
      if (clientEvents.length > 100) clientEvents.shift();
      return { accepted: true };
    },
    async config({ request }) {
      const patch = await readJsonBody(request);
      const { config: current } = loadConfig(dataDir);
      const merged = mergeConfigPatch(current, patch);
      const { config, mtime } = saveConfig(dataDir, merged);
      return statePayload(config, mtime);
    },
    async iconsSearch({ url }) {
      const query = url.searchParams.get('q') || '';
      const limit = Number(url.searchParams.get('limit')) || 96;
      const offset = Number(url.searchParams.get('offset')) || 0;
      return catalog.search(query, { limit, offset });
    },
    async iconsGet({ url }) {
      const names = (url.searchParams.get('names') || '')
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean)
        .slice(0, 200);
      return { icons: catalog.getIconBodies(names) };
    },
  };

  const routes = [
    { suffix: '/state', method: 'GET', run: handlers.state },
    { suffix: '/health', method: 'GET', run: handlers.health },
    { suffix: '/client/report', method: 'POST', run: handlers.clientReport },
    { suffix: '/config', method: 'PUT', run: handlers.config },
    { suffix: '/icons/search', method: 'GET', run: handlers.iconsSearch },
    { suffix: '/icons/get', method: 'GET', run: handlers.iconsGet },
  ];

  function createHandler(route) {
    return async function handler(request, response) {
      const method = String(request.method ?? 'GET').toUpperCase();
      const head = method === 'HEAD';
      try {
        if (route.method === 'PUT' || route.method === 'POST') {
          if (method !== route.method) throw bad(405, 'method-not-allowed', `Only ${route.method} is supported`);
          if (!isTrustedAction(request)) {
            throw bad(403, 'forbidden', 'The request failed the same-origin check', 'Use the DSH page');
          }
        } else if (method !== 'GET' && method !== 'HEAD') {
          throw bad(405, 'method-not-allowed', 'Only GET is supported');
        }
        const url = parseUrl(request);
        const value = await route.run({ request, response, url, head });
        sendJson(response, 200, { ok: true, value: value === undefined ? null : value }, head);
      } catch (error) {
        const httpError = error instanceof HttpError
          ? error
          : bad(500, 'internal-error', error?.message || 'Internal server error');
        if (httpError.status >= 500) logger?.warn?.('[dsh-better-rail]', error);
        if (response.headersSent === true) {
          try {
            response.end();
          } catch {
            /* connection already gone */
          }
          return;
        }
        sendJson(response, httpError.status, {
          ok: false,
          error: {
            code: httpError.code,
            message: httpError.message,
            ...(httpError.hint === undefined ? {} : { hint: httpError.hint }),
          },
        }, head);
      }
    };
  }

  return {
    API,
    dataDir,
    configPath: configPath(dataDir),
    catalog,
    routes,
    createHandler,
    getConfig: () => loadConfig(dataDir),
  };
}

/**
 * Cordis plugin entry: registers the HTTP routes as plugin-owned effects.
 * @param {object} ctx Cordis context exposing `webServer`.
 * @param {object} [config] plugin config from cordis.patch.yml.
 */
export function apply(ctx, config = {}) {
  const service = createService({ config, logger: ctx?.logger ?? null });
  for (const route of service.routes) {
    const handler = service.createHandler(route);
    const register = () => ctx.webServer.register({
      kind: 'exact',
      path: `${API}${route.suffix}`,
      handler,
    });
    const label = `dsh-better-rail:${route.suffix}`;
    if (typeof ctx.effect === 'function') ctx.effect(register, label);
    else register();
  }
  return { service };
}

/** Optional Host services; the plugin is inert without the web server. */
export const inject = ['webServer'];

/** Test hooks. */
export const __test = {
  API,
  TRUST_HEADER,
  HttpError,
  createService,
  mergeConfigPatch,
  normalizeConfig,
  loadConfig,
  saveConfig,
  collectRequiredIconNames,
  isTrustedAction,
  readJsonBody,
};
