import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = (name) => readFileSync(join(root, 'client-src', name), 'utf8');

function loadShared() {
  const dict = JSON.parse(src('dict.json'));
  const reactStub = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_sub, get) => get(),
    useEffect: () => {},
    useLayoutEffect: () => {},
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useMemo: (fn) => fn(),
    useRef: (init) => ({ current: init }),
    Fragment: Symbol('Fragment'),
  };
  const factory = new Function('React', 'STYLES', 'DICT', src('shared.js'));
  return { shared: factory(reactStub, '', dict), React: reactStub };
}

function loadModule(filename) {
  return new Function(`return (${src(filename).trim()});`)();
}

describe('client shared pure logic', () => {
  it('filters and sorts recent rows across workspaces', () => {
    const { shared } = loadShared();
    const sessions = {
      ids: ['s-old', 's-blank', 's-sub', 's-child', 's-archived', 's-new', 's-ungrouped'],
      byId: {
        's-old': { id: 's-old', title: 'Old chat', updatedAt: 1000, running: false },
        's-blank': { id: 's-blank', title: 'Blank', blank: true, updatedAt: 9000 },
        's-sub': { id: 's-sub', title: 'Subagent', origin: 'subagent', updatedAt: 8000 },
        's-child': { id: 's-child', title: 'Child', parentId: 's-new', updatedAt: 7000 },
        's-archived': { id: 's-archived', title: 'Archived', updatedAt: 6000 },
        's-new': { id: 's-new', displayTitle: 'Newest chat', updatedAt: 5000, running: true },
        's-ungrouped': { id: 's-ungrouped', title: 'Orphan', updatedAt: 3000 },
      },
    };
    const workspaces = {
      archivedSessionIds: ['s-archived'],
      items: [
        { workspaceId: 'ws-a', title: 'Alpha', sessionIds: ['s-old', 's-new'] },
      ],
    };

    const rows = shared.buildRecentRows(sessions, workspaces);
    assert.deepEqual(rows.map((r) => r.id), ['s-new', 's-ungrouped', 's-old']);
    assert.equal(rows[0].title, 'Newest chat');
    assert.equal(rows[0].running, true);
    assert.equal(rows[0].workspaceId, 'ws-a');
    assert.equal(rows[0].workspaceTitle, 'Alpha');
    assert.equal(rows[1].workspaceId, null);
    assert.equal(rows[1].workspaceTitle, '');
    assert.deepEqual(shared.buildRecentRows(null, workspaces), []);
  });

  it('computes pagination slices in steps of 20 up to limit', () => {
    const { shared } = loadShared();
    assert.deepEqual(shared.computeSlice(65, 50, 20), {
      shown: 20,
      cappedTotal: 50,
      remaining: 30,
      nextStep: 20,
      hasMore: true,
    });
    assert.deepEqual(shared.computeSlice(65, 50, 40), {
      shown: 40,
      cappedTotal: 50,
      remaining: 10,
      nextStep: 10,
      hasMore: true,
    });
    assert.deepEqual(shared.computeSlice(65, 50, 60), {
      shown: 50,
      cappedTotal: 50,
      remaining: 0,
      nextStep: 0,
      hasMore: false,
    });
    assert.deepEqual(shared.computeSlice(25, 12, 20), {
      shown: 12,
      cappedTotal: 12,
      remaining: 0,
      nextStep: 0,
      hasMore: false,
    });
  });

  it('formats relative times in Chinese and English', () => {
    const { shared } = loadShared();
    const now = Date.UTC(2026, 5, 15, 12, 0, 0);
    assert.equal(shared.formatRelativeTime(0, true, now), '');
    assert.equal(shared.formatRelativeTime(now - 30_000, true, now), '刚刚');
    assert.equal(shared.formatRelativeTime(now - 30_000, false, now), 'now');
    assert.equal(shared.formatRelativeTime(now - 5 * 60_000, true, now), '5m');
    assert.equal(shared.formatRelativeTime(now - 3 * 3600_000, false, now), '3h');
    assert.equal(shared.formatRelativeTime(now - 7 * 86400_000, true, now), '7d');
    const oldDate = new Date(2026, 0, 5, 8, 0, 0).getTime();
    assert.equal(shared.formatRelativeTime(oldDate, true, now), '01/05');
  });

  it('normalizes #rgb colors, workspaces.collapsed, and resets dialog anchor when omitted', () => {
    const { shared } = loadShared();
    const normalized = shared.normalizeConfig({
      projects: { 'ws-1': { icon: 'Rocket', color: '#abc' } },
      workspaces: { collapsed: true },
    });
    assert.deepEqual(normalized.projects['ws-1'], { icon: 'rocket', color: '#aabbcc' });
    assert.equal(normalized.workspaces.collapsed, true);
    assert.equal(shared.defaultConfig().workspaces.collapsed, false);

    shared.openDialog('recent', null, { x: 100, y: 200 });
    assert.deepEqual(shared.getState().dialog.anchor, { x: 100, y: 200 });
    shared.openDialog('project', 'ws-1');
    assert.equal(shared.getState().dialog.anchor, null);
    assert.equal(shared.getState().dialog.workspaceId, 'ws-1');
  });

  it('toggles the settings dialog from the gear and keeps position/size on tab switch', () => {
    const { shared } = loadShared();
    shared.openDialog('recent', null, { x: 120, y: 300 });
    assert.equal(shared.getState().dialog.open, true);
    assert.equal(shared.getState().dialog.pos, null);

    shared.setDialogPos({ x: 450, y: 260 });
    shared.setDialogSize({ width: 520, height: 640 });
    assert.deepEqual(shared.getState().dialog.pos, { x: 450, y: 260 });

    // Switching between Project icons and Recent must never move a dragged panel.
    shared.setDialogTab('project');
    assert.deepEqual(shared.getState().dialog.pos, { x: 450, y: 260 });
    assert.deepEqual(shared.getState().dialog.size, { width: 520, height: 640 });
    shared.setDialogTab('recent');
    assert.deepEqual(shared.getState().dialog.pos, { x: 450, y: 260 });
    assert.deepEqual(shared.getState().dialog.size, { width: 520, height: 640 });

    // Gear click on the open tab closes it.
    shared.toggleDialog('recent', null, { x: 120, y: 300 });
    assert.equal(shared.getState().dialog.open, false);

    // Reopening defaults to sidebar-adjacent placement (pos null) and keeps chosen size.
    shared.toggleDialog('project', 'ws-2', { x: 60, y: 80 });
    assert.equal(shared.getState().dialog.open, true);
    assert.equal(shared.getState().dialog.tab, 'project');
    assert.equal(shared.getState().dialog.workspaceId, 'ws-2');
    assert.equal(shared.getState().dialog.pos, null);
    assert.deepEqual(shared.getState().dialog.size, { width: 520, height: 640 });
    shared.closeDialog();
  });

  it('derives the Recent icon filter, tone presets, and preview palette', () => {
    const { shared } = loadShared();
    assert.equal(shared.iconFilter(1, 1), undefined);
    assert.equal(shared.iconFilter(0, 1), 'saturate(0) brightness(1)');
    assert.equal(shared.iconFilter(1.3, 1.05), 'saturate(1.3) brightness(1.05)');
    assert.equal(shared.iconFilter(9, 0), 'saturate(2) brightness(0.2)');

    const defaults = shared.defaultConfig().recent;
    assert.equal(defaults.iconSaturation, 1);
    assert.equal(defaults.iconBrightness, 1);
    assert.equal(defaults.iconSize, 10);
    assert.equal(defaults.iconStrokeWidth, 2.75);
    assert.equal(defaults.iconOpacity, 0.6);
    assert.equal(defaults.textColor, null);
    assert.equal(shared.defaultConfig().projectIcon.enabled, true);

    const normalized = shared.normalizeConfig({
      projectIcon: { enabled: false },
      recent: { iconSaturation: 5, iconBrightness: 0.1, textColor: '#ABC' },
    });
    assert.equal(normalized.recent.iconSaturation, 2);
    assert.equal(normalized.recent.iconBrightness, 0.2);
    assert.equal(normalized.recent.textColor, '#aabbcc');
    assert.equal(normalized.projectIcon.enabled, false);

    assert.deepEqual(shared.RECENT_TONE_PRESETS.map((preset) => preset.id), ['default', 'soft', 'mono', 'vivid']);
    assert.deepEqual(shared.RECENT_ICON_DEFAULTS, {
      iconSize: 10,
      iconStrokeWidth: 2.75,
      iconOpacity: 0.6,
      iconSaturation: 1,
      iconBrightness: 1,
    });

    const samples = shared.collectPreviewSamples({
      projectIcon: { defaultIcon: 'folder' },
      projects: { a: { icon: 'rocket', color: '#3b82f6' } },
    });
    assert.equal(samples[0].icon, 'rocket');
    assert.equal(samples[0].color, '#3b82f6');
    assert.equal(samples.length, 5);
    assert.ok(samples.some((sample) => sample.color === ''));
  });
});

describe('client slot components defensive guards', () => {  it('returns null gracefully when host hooks are unavailable', () => {
    const { shared, React } = loadShared();
    const registered = {};
    const ctx = {
      slots: {
        inject: (name, fn) => {
          fn();
          return () => {};
        },
        register: (opts, component) => {
          registered[opts.id] = component;
          return () => {};
        },
      },
      get: () => null,
    };

    const cleanupRecent = loadModule('recent.js')(ctx, shared, React);
    assert.equal(typeof registered['dsh-better-rail.recent'], 'function');
    assert.equal(registered['dsh-better-rail.session-icon'], undefined, 'workspace session rows carry no icon');

    // Missing useSessions / useWorkspaces must not throw.
    assert.equal(registered['dsh-better-rail.recent']({ wide: true }), null);

    cleanupRecent();
  });

  it('registers workspace context menu and palette icon once via ctx.inject without duplicating', () => {
    const { shared, React } = loadShared();
    let registerCount = 0;
    let disposedCount = 0;
    let menuContribution = null;
    const registeredSlots = [];
    const menus = {
      register: (contribution) => {
        registerCount += 1;
        menuContribution = contribution;
        return () => {
          disposedCount += 1;
        };
      },
    };
    const ctx = {
      slots: {
        inject: (_name, fn) => {
          fn();
          return () => {};
        },
        register: (opts) => {
          registeredSlots.push(opts);
          return () => {};
        },
      },
      get: (name) => (name === 'contextMenus' ? menus : null),
      inject: (deps, cb) => {
        assert.deepEqual(deps, ['contextMenus']);
        cb({ contextMenus: menus });
        return { dispose: () => {} };
      },
    };

    const cleanup = loadModule('recent.js')(ctx, shared, React);
    assert.equal(registerCount, 1);
    assert.ok(registeredSlots.some((slot) => slot.name === 'contextMenu.icon' && slot.key === 'dsh-better-rail.palette'));
    const actions = menuContribution.resolve({ workspaceId: 'ws-1' });
    assert.deepEqual(actions[0].icon, { key: 'dsh-better-rail.palette' });
    cleanup();
    assert.equal(disposedCount, 1);
  });
});

describe('built client artifact', () => {
  it('never registers project icons on workspace session rows', () => {
    const built = readFileSync(join(root, 'client.js'), 'utf8');
    assert.equal(built.includes('sidebar.session.row.leading'), false);
    assert.equal(built.includes('dsh-better-rail.session-icon'), false);
    assert.equal(src('styles.js').includes('dbr-session-icon'), false);
  });

  it('keeps the session-icon module out of the build manifest', () => {
    const build = readFileSync(join(root, 'scripts', 'build-client.mjs'), 'utf8');
    assert.equal(build.includes('session-icons'), false);
    const built = readFileSync(join(root, 'client.js'), 'utf8');
    assert.ok(built.includes('data-dbr-ws-toggle'));
    assert.ok(built.includes('data-dbr-unified-scroll'));
    assert.ok(built.includes('recent-render'));
  });
});

describe('settings UI and window-drag compatibility', () => {
  function walk(node, visit) {
    if (node === null || node === undefined || typeof node === 'boolean') return;
    if (Array.isArray(node)) {
      for (const child of node) walk(child, visit);
      return;
    }
    if (typeof node === 'object' && typeof node.type === 'function') {
      walk(node.type(node.props || {}), visit);
      return;
    }
    if (typeof node === 'object') {
      visit(node);
      walk(node.children || [], visit);
    }
  }

  it('renders a modeless dialog without any full-window backdrop', () => {
    const { shared, React } = loadShared();
    const slots = {};
    const ctx = {
      slots: {
        inject: (_name, fn) => { fn(); return () => {}; },
        register: (opts, component) => { slots[opts.name] = component; return () => {}; },
      },
    };
    const cleanup = loadModule('settings.js')(ctx, shared, React);
    try {
      shared.openDialog('recent', null, { x: 400, y: 100 });
      const Dialog = slots['shell.overlay'];
      assert.equal(typeof Dialog, 'function');
      const root = Dialog({});
      assert.ok(String(root.props.className).includes('dbr-dialog'));
      assert.equal(root.props.role, 'dialog');
      assert.equal(root.props['aria-modal'], 'false');

      const classes = [];
      walk(root, (el) => {
        if (el.props && typeof el.props.className === 'string') classes.push(el.props.className);
      });
      assert.equal(classes.some((c) => c.includes('dbr-backdrop')), false, 'no backdrop element');
      assert.ok(classes.some((c) => c.includes('dbr-titlebar')), 'has a draggable title bar');
      assert.ok(classes.some((c) => c.includes('dbr-seg')), 'has compact segmented tabs');
      assert.ok(classes.some((c) => c.includes('dbr-resize-grip')), 'has a resize grip');
      for (const edge of ['dbr-rz-n', 'dbr-rz-s', 'dbr-rz-e', 'dbr-rz-w']) {
        assert.ok(classes.some((c) => c.split(/\s+/).includes(edge)), `has ${edge} resize handle`);
      }
      assert.equal(classes.some((c) => c.split(/\s+/).includes('dbr-sidenav')), false, 'no side navigation rail');

      // Switching to the project tab also renders cleanly.
      shared.setDialogTab('project');
      assert.doesNotThrow(() => walk(Dialog({}), () => {}));

      // Embedded Settings page renders cleanly on both tabs.
      const Page = slots['settings.section'];
      assert.doesNotThrow(() => walk(Page({}), () => {}));
    } finally {
      cleanup();
      shared.closeDialog();
    }
  });

  it('marks the panel no-drag and keeps locale keys complete in zh and en', () => {
    const css = src('styles.js');
    assert.ok(css.includes('-webkit-app-region: no-drag'));
    assert.ok(!css.includes('dbr-backdrop'));
    const settingsCode = src('settings.js');
    assert.ok(settingsCode.includes('"ns-resize"'), 'supports vertical edge resize');
    assert.ok(settingsCode.includes('"ew-resize"'), 'supports horizontal edge resize');
    assert.ok(settingsCode.includes('localStorage'), 'persists fixed panel bounds');

    const dict = JSON.parse(src('dict.json'));
    const keys = new Set();
    for (const file of ['shared.js', 'recent.js', 'settings.js', 'workspace-icons.js', 'workspace-collapse.js']) {
      const code = src(file);
      for (const match of code.matchAll(/shared\.t\(\s*"([^"]+)"/g)) keys.add(match[1]);
      for (const match of code.matchAll(/(?:labelKey|descKey):\s*"([^"]+)"/g)) keys.add(match[1]);
    }
    for (const key of keys) {
      assert.equal(typeof dict.zh[key], 'string', `missing zh locale for ${key}`);
      assert.equal(typeof dict.en[key], 'string', `missing en locale for ${key}`);
    }
  });
});
