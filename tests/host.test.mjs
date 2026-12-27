import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

import {
  CATALOG_PATH,
  CORE_UI_ICONS,
  LucideCatalog,
  TRUST_HEADER,
  collectRequiredIconNames,
  createService,
  defaultConfig,
  isTrustedAction,
  loadConfig,
  mergeConfigPatch,
  normalizeConfig,
  saveConfig,
  __test,
} from '../index.js';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Collect a fetch response as JSON. */
async function json(response) {
  return { status: response.status, body: await response.json() };
}

describe('configuration', () => {
  it('starts from the documented defaults', () => {
    assert.deepEqual(defaultConfig(), {
      version: 1,
      projects: {},
      projectIcon: { enabled: true, size: 16, strokeWidth: 2.25, replaceDefaultIcon: true, defaultIcon: 'folder' },
      workspaces: { collapsed: false },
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
    });
  });

  it('clamps and normalizes every value', () => {
    const config = normalizeConfig({
      projects: {
        'ws-1': { icon: 'Rocket', color: '#ABC' },
        'ws-2': { icon: 'not a name!', color: '#123456' },
        'ws-3': { icon: '', color: 'red' },
        '': { icon: 'folder' },
      },
      projectIcon: { enabled: false, size: 99, strokeWidth: 0, replaceDefaultIcon: false, defaultIcon: 'FOLDER' },
      workspaces: { collapsed: true },
      recent: {
        limit: 0,
        iconOpacity: 2,
        iconSaturation: 9,
        iconBrightness: 0,
        iconSize: 100,
        iconStrokeWidth: 9,
        showIcon: true,
        textColor: '#ABC',
      },
    });
    assert.deepEqual(config.projects, {
      'ws-1': { icon: 'rocket', color: '#aabbcc' },
      'ws-2': { color: '#123456' },
    });
    assert.equal(config.projectIcon.size, 24);
    assert.equal(config.projectIcon.strokeWidth, 0.75);
    assert.equal(config.projectIcon.replaceDefaultIcon, false);
    assert.equal(config.projectIcon.defaultIcon, 'folder');
    assert.equal(config.projectIcon.enabled, false);
    assert.equal(config.workspaces.collapsed, true);
    assert.equal(config.recent.limit, 1);
    assert.equal(config.recent.iconOpacity, 1);
    assert.equal(config.recent.iconSaturation, 2);
    assert.equal(config.recent.iconBrightness, 0.2);
    assert.equal(config.recent.iconSize, 20);
    assert.equal(config.recent.iconStrokeWidth, 3);
    assert.equal(config.recent.showIcon, true);
    assert.equal(config.recent.textColor, '#aabbcc');
  });

  it('merges a single-project patch and clears empty entries', () => {
    const base = normalizeConfig({ projects: { a: { icon: 'rocket', color: '#3b82f6' } } });
    const withIcon = mergeConfigPatch(base, { projectPatch: { key: 'a', icon: 'database' } });
    assert.deepEqual(withIcon.projects.a, { icon: 'database', color: '#3b82f6' });
    const cleared = mergeConfigPatch(withIcon, { projectPatch: { key: 'a', icon: null, color: null } });
    assert.equal(cleared.projects.a, undefined);
    const added = mergeConfigPatch(cleared, { projectPatch: { key: 'b', color: '#22c55e' }, workspaces: { collapsed: true } });
    assert.deepEqual(added.projects.b, { color: '#22c55e' });
    assert.equal(added.workspaces.collapsed, true);
  });

  it('persists atomically and reads the normalized file back', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dbr-store-'));
    try {
      const saved = saveConfig(dir, { recent: { limit: 7 } });
      assert.equal(saved.config.recent.limit, 7);
      const raw = JSON.parse(await readFile(join(dir, 'config.json'), 'utf8'));
      assert.equal(raw.recent.limit, 7);
      const loaded = loadConfig(dir);
      assert.equal(loaded.corrupted, false);
      assert.equal(loaded.config.recent.limit, 7);
      assert.ok((await stat(join(dir, 'config.json'))).size > 0);

      await writeFile(join(dir, 'config.json'), '{ not json', 'utf8');
      const broken = loadConfig(dir);
      assert.equal(broken.corrupted, true);
      assert.equal(broken.config.recent.limit, 50);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('collects core and configured icon names', () => {
    const names = collectRequiredIconNames(normalizeConfig({
      projects: { a: { icon: 'rocket' }, b: { color: '#fff' } },
      projectIcon: { defaultIcon: 'briefcase' },
    }));
    for (const name of CORE_UI_ICONS) assert.ok(names.includes(name), name);
    assert.ok(names.includes('rocket'));
    assert.ok(names.includes('briefcase'));
  });
});

describe('catalog', () => {
  const catalog = new LucideCatalog(CATALOG_PATH);

  it('loads the complete offline library', () => {
    assert.ok(catalog.count() > 2000, `expected the full Lucide set, got ${catalog.count()}`);
  });

  it('searches English, Chinese, and aliases', () => {
    const rocket = catalog.search('rocket', { limit: 5 });
    assert.equal(rocket.items[0].n, 'rocket');
    assert.ok(rocket.items[0].b.includes('<path'));

    const zh = catalog.search('火箭', { limit: 5 });
    assert.ok(zh.items.some((item) => item.n === 'rocket'), 'Chinese keyword resolves rocket');

    const alias = catalog.search('alert-triangle', { limit: 5 });
    assert.ok(alias.total > 0);
    assert.ok(alias.items.some((item) => item.n === 'triangle-exclamation-point'), 'alias resolves its canonical icon');

    const multi = catalog.search('文件夹 代码', { limit: 5 });
    assert.ok(multi.total > 0, 'multi-word Chinese query matches');
  });

  it('returns bodies for names and aliases', () => {
    const bodies = catalog.getIconBodies(['folder', 'rocket', 'alert-triangle']);
    assert.ok(bodies.folder.includes('<path'));
    assert.ok(bodies.rocket.includes('<path'));
    assert.ok(bodies['triangle-exclamation-point'], 'alias resolves to the canonical body');
  });

  it('paginates without duplicates', () => {
    const page1 = catalog.search('', { limit: 10, offset: 0 });
    const page2 = catalog.search('', { limit: 10, offset: 10 });
    assert.equal(page1.items.length, 10);
    assert.equal(page2.items.length, 10);
    assert.notEqual(page1.items[0].n, page2.items[0].n);
  });
});

describe('trust check', () => {
  const base = {
    headers: { [TRUST_HEADER]: '1', host: '127.0.0.1:57213' },
    socket: { remoteAddress: '127.0.0.1' },
  };

  it('accepts a loopback same-origin mutation', () => {
    assert.equal(isTrustedAction(base), true);
    assert.equal(isTrustedAction({ ...base, headers: { ...base.headers, origin: 'http://127.0.0.1:57213' } }), true);
  });

  it('rejects a missing header, a foreign origin, and a non-loopback peer', () => {
    assert.equal(isTrustedAction({ ...base, headers: { host: '127.0.0.1' } }), false);
    assert.equal(isTrustedAction({ ...base, headers: { ...base.headers, origin: 'https://evil.example' } }), false);
    assert.equal(isTrustedAction({ ...base, socket: { remoteAddress: '10.0.0.8' } }), false);
    assert.equal(isTrustedAction({ ...base, headers: { ...base.headers, 'sec-fetch-site': 'cross-site' } }), false);
  });
});

describe('HTTP surface', () => {
  let dir;
  let server;
  let origin;

  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'dbr-http-'));
    const service = createService({ config: { dataDir: dir } });
    server = createServer((request, response) => {
      const route = service.routes.find((candidate) => request.url.startsWith(candidate.suffix));
      if (!route) {
        response.writeHead(404).end();
        return;
      }
      service.createHandler(route)(request, response);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    origin = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });

  it('serves state with the core icon bodies', async () => {
    const { status, body } = await json(await fetch(`${origin}/state`));
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.value.config.recent.limit, 50);
    assert.ok(body.value.iconBodies.folder);
    assert.ok(body.value.totalIcons > 2000);
  });

  it('serves icon search and batch bodies', async () => {
    const search = await json(await fetch(`${origin}/icons/search?q=rocket&limit=3`));
    assert.equal(search.status, 200);
    assert.ok(search.body.value.items.some((item) => item.n === 'rocket'));
    const get = await json(await fetch(`${origin}/icons/get?names=rocket,folder`));
    assert.ok(get.body.value.icons.rocket);
    assert.ok(get.body.value.icons.folder);
  });

  it('rejects an unauthenticated config write and accepts a trusted one', async () => {
    const forbidden = await json(await fetch(`${origin}/config`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ recent: { limit: 9 } }),
    }));
    assert.equal(forbidden.status, 403);

    const accepted = await json(await fetch(`${origin}/config`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', [TRUST_HEADER]: '1' },
      body: JSON.stringify({ recent: { limit: 9 }, projectPatch: { key: 'ws-1', icon: 'rocket', color: '#3b82f6' } }),
    }));
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.value.config.recent.limit, 9);
    assert.deepEqual(accepted.body.value.config.projects['ws-1'], { icon: 'rocket', color: '#3b82f6' });
    assert.ok(accepted.body.value.iconBodies.rocket);

    const reloaded = loadConfig(dir);
    assert.equal(reloaded.config.recent.limit, 9);
  });

  it('rejects malformed bodies and unsupported methods', async () => {
    const malformed = await json(await fetch(`${origin}/config`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', [TRUST_HEADER]: '1' },
      body: '{ nope',
    }));
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.error.code, 'bad-json');

    const method = await json(await fetch(`${origin}/state`, { method: 'POST' }));
    assert.equal(method.status, 405);
  });

  it('records trusted client diagnostics and exposes them on /health', async () => {
    const initial = await json(await fetch(`${origin}/health`));
    assert.equal(initial.status, 200);
    assert.equal(initial.body.value.plugin, 'dsh-better-rail');
    assert.equal(initial.body.value.client, null);

    const rejected = await json(await fetch(`${origin}/client/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event: 'recent-render' }),
    }));
    assert.equal(rejected.status, 403);

    const accepted = await json(await fetch(`${origin}/client/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', [TRUST_HEADER]: '1' },
      body: JSON.stringify({ event: 'recent-render', data: { rows: 3 } }),
    }));
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.value.accepted, true);

    const after = await json(await fetch(`${origin}/health`));
    assert.equal(after.body.value.client.event, 'recent-render');
    assert.equal(after.body.value.client.data.rows, 3);
  });
});

describe('bundle inventory', () => {
  it('declares the client entry and hosts the catalog it serves', async () => {
    const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
    assert.equal(manifest.name, 'dsh-better-rail');
    assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
    assert.equal(manifest.dsh.client.platform, 'web');
    assert.equal(manifest.dsh.client.immediately, true);
    assert.ok(manifest.exports['./client']);
    assert.ok((await stat(join(root, 'client.js'))).size > 10_000);
    assert.ok((await stat(join(root, 'data', 'lucide-catalog.json'))).size > 100_000);
    assert.ok(__test.API.startsWith('/api/'));
  });

  it('ships the documented locale metadata and artwork', async () => {
    for (const locale of ['en', 'zh']) {
      const meta = JSON.parse(await readFile(join(root, 'locale', `${locale}.json`), 'utf8'));
      assert.ok(meta.meta.title.length > 2);
      assert.ok(meta.meta.description.length > 20);
      assert.match(meta.meta.detail, /^docs\/DETAIL/);
      const detail = await readFile(join(root, meta.meta.detail.replace(/^\.\//, '')), 'utf8');
      assert.match(detail, /^!\[[^\]]+\]\([^)]+\.svg\)/);
    }
    const icon = await readFile(join(root, 'icon.svg'), 'utf8');
    assert.match(icon, /<svg[^>]+viewBox="0 0 36 36"/);
  });
});
