function (ctx, shared, React) {
  const h = React.createElement;
  const COLOR_PRESETS = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#14b8a6",
    "#3b82f6",
    "#6366f1",
    "#a855f7",
    "#ec4899",
    "#94a3b8",
  ];

  function Switch(props) {
    return h("button", {
      type: "button",
      role: "switch",
      className: "dbr-switch",
      "aria-checked": props.checked ? "true" : "false",
      "aria-label": props.label,
      onClick: () => props.onChange(!props.checked),
    });
  }

  function ToggleRow(props) {
    return h(
      "div",
      { className: "dbr-control-row" },
      h("span", { className: "dbr-control-label" }, props.label),
      h(Switch, props),
    );
  }

  function SliderRow(props) {
    const value = Number(props.value);
    const text = typeof props.format === "function" ? props.format(value) : String(value);
    const hasDefault = typeof props.defaultValue === "number" && Number.isFinite(props.defaultValue);
    const modified = hasDefault && !shared.approxEqual(value, props.defaultValue);
    const defaultText = hasDefault
      ? (typeof props.format === "function" ? props.format(props.defaultValue) : String(props.defaultValue))
      : "";
    const reset = () => {
      if (!hasDefault || !modified) return;
      props.onInput(props.defaultValue);
    };
    const title = hasDefault
      ? (modified
        ? shared.t("recent.resetItem", { value: defaultText })
        : shared.t("recent.defaultValue", { value: defaultText }))
      : undefined;
    return h(
      "div",
      { className: "dbr-control-row", "data-disabled": props.disabled ? "true" : "false" },
      h("span", { className: "dbr-control-label" }, props.label),
      h(
        "div",
        { className: "dbr-slider-group" },
        h("input", {
          type: "range",
          className: "dbr-slider",
          min: props.min,
          max: props.max,
          step: props.step,
          value,
          disabled: Boolean(props.disabled),
          title,
          onChange: (event) => props.onInput(Number(event.target.value)),
          onDoubleClick: reset,
        }),
        h("span", {
          className: "dbr-val",
          "data-modified": modified ? "true" : "false",
          title,
          onDoubleClick: reset,
        }, text),
      ),
    );
  }

  function SliderNumberRow(props) {
    const value = Number(props.value);
    const clamp = (raw) => {
      const parsed = Number.parseInt(String(raw), 10);
      if (!Number.isFinite(parsed)) return value;
      return Math.min(props.max, Math.max(props.min, parsed));
    };
    return h(
      "div",
      { className: "dbr-control-row", "data-disabled": props.disabled ? "true" : "false" },
      h("span", { className: "dbr-control-label" }, props.label),
      h(
        "div",
        { className: "dbr-slider-group" },
        h("input", {
          type: "range",
          className: "dbr-slider",
          min: props.min,
          max: props.max,
          step: props.step,
          value,
          disabled: Boolean(props.disabled),
          onChange: (event) => props.onInput(clamp(event.target.value)),
        }),
        h("input", {
          type: "number",
          className: "dbr-num",
          min: props.min,
          max: props.max,
          step: props.step,
          value,
          disabled: Boolean(props.disabled),
          onChange: (event) => props.onInput(clamp(event.target.value)),
        }),
      ),
    );
  }

  function Tabs(props) {
    const tabs = [
      { id: "project", label: shared.t("tab.project") },
      { id: "recent", label: shared.t("tab.recent") },
    ];
    return h(
      "div",
      { className: "dbr-tabs", role: "tablist" },
      tabs.map((tab) => h("button", {
        key: tab.id,
        type: "button",
        role: "tab",
        className: "dbr-tab",
        "data-active": props.tab === tab.id ? "true" : "false",
        "aria-selected": props.tab === tab.id ? "true" : "false",
        onClick: () => props.onChange(tab.id),
      }, tab.label)),
    );
  }

  const EMPTY_WORKSPACES = { items: [] };
  function noopUseWorkspaces() {
    return EMPTY_WORKSPACES;
  }

  function ProjectTabBody(props) {
    const rail = shared.useRailState();
    const config = rail.config;
    const useWorkspaces = props.hasWorkspaces ? props.useWorkspaces : noopUseWorkspaces;
    const workspaceState = useWorkspaces((value) => value);
    const list = (workspaceState && workspaceState.items) || [];
    const [selected, setSelected] = React.useState(props.workspaceId || null);
    const [query, setQuery] = React.useState("");
    const [items, setItems] = React.useState([]);
    const [total, setTotal] = React.useState(0);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [hexDraft, setHexDraft] = React.useState("");
    const [styleOpen, setStyleOpen] = React.useState(false);
    const querySeq = React.useRef(0);

    React.useEffect(() => {
      if (props.workspaceId) setSelected(props.workspaceId);
    }, [props.workspaceId]);

    React.useEffect(() => {
      if (selected && list.some((workspace) => workspace.workspaceId === selected)) return;
      setSelected(list.length > 0 ? list[0].workspaceId : null);
    }, [list, selected]);

    const entry = selected ? config.projects[selected] || null : null;
    const iconName = selected ? shared.projectIconName(selected) : null;
    const color = entry && entry.color ? entry.color : "";

    React.useEffect(() => {
      setHexDraft(entry && entry.color ? entry.color : "");
    }, [selected, entry && entry.color]);

    React.useEffect(() => {
      const seq = ++querySeq.current;
      let alive = true;
      setLoading(true);
      const timer = window.setTimeout(() => {
        shared.searchIcons(query, 0, 96)
          .then((result) => {
            if (!alive || seq !== querySeq.current) return;
            const nextItems = Array.isArray(result.items) ? result.items : [];
            setItems(nextItems);
            setTotal(Number(result.total) || 0);
            setError(null);
            const bodies = {};
            for (const item of nextItems) bodies[item.n] = item.b;
            shared.cacheBodies(bodies);
          })
          .catch((reason) => {
            if (!alive || seq !== querySeq.current) return;
            setError(reason && reason.message ? reason.message : String(reason));
          })
          .finally(() => {
            if (alive && seq === querySeq.current) setLoading(false);
          });
      }, query ? 120 : 0);
      return () => {
        alive = false;
        window.clearTimeout(timer);
      };
    }, [query]);

    function loadMore() {
      const seq = ++querySeq.current;
      setLoading(true);
      shared.searchIcons(query, items.length, 96)
        .then((result) => {
          if (seq !== querySeq.current) return;
          const extra = Array.isArray(result.items) ? result.items : [];
          setItems((previous) => previous.concat(extra));
          setTotal(Number(result.total) || 0);
          const bodies = {};
          for (const item of extra) bodies[item.n] = item.b;
          shared.cacheBodies(bodies);
        })
        .catch((reason) => setError(reason && reason.message ? reason.message : String(reason)))
        .finally(() => setLoading(false));
    }

    function chooseWorkspace(workspaceId) {
      setSelected(workspaceId);
      if (typeof props.onWorkspaceChange === "function") props.onWorkspaceChange(workspaceId);
    }

    const target = selected ? list.find((workspace) => workspace.workspaceId === selected) : null;
    const iconSize = config.projectIcon.size;
    const strokeWidth = config.projectIcon.strokeWidth;
    const iconsEnabled = config.projectIcon.enabled !== false;

    const targetBar = h(
      "div",
      { className: "dbr-target-bar" },
      h(
        "div",
        { className: "dbr-target-info" },
        h(
          "span",
          { className: "dbr-target-preview", style: color ? { color } : undefined },
          h(shared.IconGlyph, {
            name: iconName || "folder",
            size: 20,
            strokeWidth,
            color: color || undefined,
          }),
        ),
        list.length > 1
          ? h(
            "select",
            {
              className: "dbr-select",
              value: selected || "",
              onChange: (event) => chooseWorkspace(event.target.value),
              "aria-label": shared.t("project.selector"),
            },
            list.map((workspace) => h("option", {
              key: workspace.workspaceId,
              value: workspace.workspaceId,
            }, workspace.title || workspace.path || workspace.workspaceId)),
          )
          : h("span", { className: "dbr-target-name" }, target ? target.title || target.path : shared.t("project.none")),
      ),
      h(
        "button",
        {
          type: "button",
          className: "dbr-btn-ghost",
          disabled: !selected || (!entry || (!entry.icon && !entry.color)),
          onClick: () => selected && shared.resetProject(selected),
        },
        h(shared.IconGlyph, { name: "rotate-ccw", size: 12, strokeWidth: 2 }),
        h("span", null, shared.t("project.reset")),
      ),
    );

    const colorRow = selected ? h(
      "div",
      { className: "dbr-color-row", role: "group", "aria-label": shared.t("project.color") },
      h("button", {
        type: "button",
        className: "dbr-swatch dbr-swatch-none",
        title: shared.t("project.themeColor"),
        "data-color": "",
        "data-selected": color ? "false" : "true",
        onClick: () => shared.setProject(selected, { color: null }),
      }),
      COLOR_PRESETS.map((preset) => h("button", {
        key: preset,
        type: "button",
        className: "dbr-swatch",
        style: { backgroundColor: preset },
        title: preset,
        "data-color": preset,
        "data-selected": color === preset ? "true" : "false",
        onClick: () => shared.setProject(selected, { color: preset }),
      })),
      h("input", {
        type: "color",
        className: "dbr-color-native",
        title: shared.t("project.customColor"),
        value: color || "#60a5fa",
        onChange: (event) => shared.setProject(selected, { color: event.target.value }),
      }),
      h("input", {
        type: "text",
        className: "dbr-hex",
        spellCheck: false,
        maxLength: 7,
        placeholder: "#60a5fa",
        value: hexDraft,
        "aria-label": shared.t("project.hex"),
        onChange: (event) => setHexDraft(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        },
        onBlur: () => {
          const value = hexDraft.trim();
          if (!value) {
            shared.setProject(selected, { color: null });
            return;
          }
          const normalized = value.startsWith("#") ? value : `#${value}`;
          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(normalized)) {
            shared.setProject(selected, { color: normalized.length === 4
              ? `#${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}${normalized[3]}${normalized[3]}`
              : normalized });
          } else {
            setHexDraft(color);
          }
        },
      }),
    ) : null;

    const searchWrap = h(
      "div",
      { className: "dbr-search-wrap" },
      h(shared.IconGlyph, { name: "search", size: 13, strokeWidth: 2 }),
      h("input", {
        type: "text",
        className: "dbr-search-input",
        placeholder: shared.t("project.searchPlaceholder"),
        value: query,
        onChange: (event) => setQuery(event.target.value),
        "aria-label": shared.t("project.search"),
      }),
      h("span", { className: "dbr-search-count" }, loading ? "…" : String(total)),
    );

    const cells = items.map((item) => h(
      "button",
      {
        key: item.n,
        type: "button",
        className: "dbr-cell",
        title: item.z ? `${item.n} · ${item.z}` : item.n,
        "data-selected": entry && entry.icon === item.n ? "true" : "false",
        onClick: () => {
          if (!selected) return;
          shared.cacheBodies({ [item.n]: item.b });
          shared.setProject(selected, { icon: item.n });
        },
      },
      h(shared.RawIcon, { body: item.b, size: 18, strokeWidth: 2 }),
    ));

    if (items.length === 0) {
      cells.push(h("div", { key: "__empty", className: "dbr-grid-empty" }, loading
        ? shared.t("project.loading")
        : shared.t("project.empty")));
    } else if (items.length < total) {
      cells.push(h("button", {
        key: "__more",
        type: "button",
        className: "dbr-load-more",
        onClick: loadMore,
      }, shared.t("project.loadMore", { shown: items.length, total })));
    }

    const styleBox = h(
      "div",
      { className: "dbr-box", "data-collapsed": styleOpen ? "false" : "true" },
      h(
        "button",
        {
          type: "button",
          className: "dbr-collapse-trigger",
          "aria-expanded": styleOpen ? "true" : "false",
          onClick: () => setStyleOpen((value) => !value),
        },
        h("span", null, shared.t("project.globalStyle")),
        h(
          "span",
          { className: "dbr-collapse-chev", "aria-hidden": "true" },
          h(shared.IconGlyph, { name: "chevron-right", size: 12, strokeWidth: 2 }),
        ),
      ),
      h(
        "div",
        { className: "dbr-collapse-body" },
        h(SliderRow, {
          label: shared.t("project.size"),
          min: 10,
          max: 24,
          step: 1,
          value: config.projectIcon.size,
          format: (value) => `${value}px`,
          onInput: (value) => shared.setProjectIcon({ size: value }),
        }),
        h(SliderRow, {
          label: shared.t("project.stroke"),
          min: 0.75,
          max: 3,
          step: 0.25,
          value: config.projectIcon.strokeWidth,
          format: (value) => Number(value).toFixed(2).replace(/\.00$/, ""),
          onInput: (value) => shared.setProjectIcon({ strokeWidth: value }),
        }),
        h(ToggleRow, {
          label: shared.t("project.unify"),
          checked: config.projectIcon.replaceDefaultIcon !== false,
          onChange: (checked) => shared.setProjectIcon({ replaceDefaultIcon: checked }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("project.unifyHint")),
      ),
    );

    const toggleBox = h(
      "div",
      { className: "dbr-box" },
      h(ToggleRow, {
        label: shared.t("project.showWorkspaceIcons"),
        checked: iconsEnabled,
        onChange: (checked) => shared.setProjectIcon({ enabled: checked }),
      }),
      h("div", { className: "dbr-hint" }, shared.t("project.showWorkspaceIconsHint")),
    );

    return h(
      React.Fragment,
      null,
      error ? h("div", { className: "dbr-error" }, error) : null,
      toggleBox,
      iconsEnabled
        ? h(
          React.Fragment,
          null,
          targetBar,
          colorRow,
          selected ? h(React.Fragment, null, searchWrap, h("div", { className: "dbr-grid" }, cells)) : null,
          styleBox,
        )
        : null,
    );
  }

  function ProjectTab(props) {
    const hasWorkspaces = typeof props.useWorkspaces === "function";
    return h(ProjectTabBody, Object.assign({}, props, {
      key: hasWorkspaces ? "ws" : "no-ws",
      hasWorkspaces,
    }));
  }

  /** Live preview of one Recent row plus a multi-color swatch strip. */
  function IconPreview(props) {
    const rc = props.recent;
    const samples = shared.collectPreviewSamples(props.config);
    const lead = samples[0] || { icon: "rocket", color: "#3b82f6" };
    const filter = shared.iconFilter(rc.iconSaturation, rc.iconBrightness);
    const glyph = (sample) => h(shared.IconGlyph, {
      name: sample.icon,
      size: rc.iconSize,
      strokeWidth: rc.iconStrokeWidth,
      color: sample.color || undefined,
      opacity: rc.iconOpacity,
      filter,
    });
    return h(
      "div",
      { className: "dbr-preview-card" },
      h(
        "div",
        { className: "dbr-preview-row" },
        h("span", { className: "dbr-preview-icon" }, glyph(lead)),
        h("span", {
          className: "dbr-preview-title",
          style: rc.textColor ? { color: rc.textColor } : undefined,
        }, shared.t("recent.previewRow")),
        h("span", { className: "dbr-preview-time" }, "2m"),
      ),
      h(
        "div",
        { className: "dbr-preview-strip" },
        h("span", { className: "dbr-preview-label" }, shared.t("recent.previewPalette")),
        h(
          "div",
          { className: "dbr-preview-chips" },
          samples.map((sample, index) => h(
            "span",
            { key: `${sample.icon}-${index}`, className: "dbr-preview-chip" },
            glyph(sample),
          )),
        ),
      ),
    );
  }

  /** One-click tone presets (standard / soft / mono / vivid). */
  function PresetPills() {
    const rail = shared.useRailState();
    const rc = rail.config.recent;
    const defaults = shared.RECENT_ICON_DEFAULTS;
    const sat = typeof rc.iconSaturation === "number" ? rc.iconSaturation : defaults.iconSaturation;
    const bri = typeof rc.iconBrightness === "number" ? rc.iconBrightness : defaults.iconBrightness;
    return h(
      "div",
      { className: "dbr-preset-row", role: "group" },
      shared.RECENT_TONE_PRESETS.map((preset) => {
        const active = shared.approxEqual(rc.iconOpacity, preset.iconOpacity)
          && shared.approxEqual(sat, preset.iconSaturation)
          && shared.approxEqual(bri, preset.iconBrightness);
        const title = shared.t("recent.presetTitle", {
          sat: Math.round(preset.iconSaturation * 100),
          bri: Math.round(preset.iconBrightness * 100),
          opacity: Math.round(preset.iconOpacity * 100),
        });
        return h(
          "button",
          {
            key: preset.id,
            type: "button",
            className: "dbr-preset-pill",
            "data-active": active ? "true" : "false",
            title,
            onClick: () => shared.setRecent({
              iconOpacity: preset.iconOpacity,
              iconSaturation: preset.iconSaturation,
              iconBrightness: preset.iconBrightness,
            }),
          },
          shared.t(preset.labelKey),
        );
      }),
    );
  }

  /** Color for the Recent conversation titles; empty means follow the theme. */
  function RecentColorControl() {
    const rail = shared.useRailState();
    const rc = rail.config.recent;
    const value = rc.textColor || "";
    const [draft, setDraft] = React.useState(value);
    React.useEffect(() => setDraft(value), [value]);
    const applyHex = () => {
      const raw = draft.trim();
      if (!raw) {
        shared.setRecent({ textColor: null });
        return;
      }
      const normalized = shared.normalizeHexColor(raw.startsWith("#") ? raw : `#${raw}`);
      if (normalized) shared.setRecent({ textColor: normalized });
      else setDraft(value);
    };
    return h(
      "div",
      { className: "dbr-box" },
      h("div", { className: "dbr-section-title" }, shared.t("recent.colorTitle")),
      h(
        "div",
        { className: "dbr-color-row", role: "group", "aria-label": shared.t("recent.color") },
        h("button", {
          type: "button",
          className: "dbr-swatch dbr-swatch-none",
          title: shared.t("recent.followTheme"),
          "data-color": "",
          "data-selected": value ? "false" : "true",
          onClick: () => shared.setRecent({ textColor: null }),
        }),
        COLOR_PRESETS.map((preset) => h("button", {
          key: preset,
          type: "button",
          className: "dbr-swatch",
          style: { backgroundColor: preset },
          title: preset,
          "data-color": preset,
          "data-selected": value === preset ? "true" : "false",
          onClick: () => shared.setRecent({ textColor: preset }),
        })),
        h("input", {
          type: "color",
          className: "dbr-color-native",
          title: shared.t("recent.customColor"),
          value: value || "#60a5fa",
          onChange: (event) => shared.setRecent({ textColor: event.target.value }),
        }),
        h("input", {
          type: "text",
          className: "dbr-hex",
          spellCheck: false,
          maxLength: 7,
          placeholder: "#60a5fa",
          value: draft,
          "aria-label": shared.t("recent.hex"),
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          },
          onBlur: applyHex,
        }),
      ),
      h("div", { className: "dbr-hint" }, shared.t("recent.colorHint")),
    );
  }

  function RecentTab() {
    const rail = shared.useRailState();
    const config = rail.config;
    const rc = config.recent;
    const defaults = shared.RECENT_ICON_DEFAULTS;
    const appearanceModified = ["iconSize", "iconStrokeWidth", "iconOpacity", "iconSaturation", "iconBrightness"]
      .some((key) => !shared.approxEqual(rc[key], defaults[key]));
    const percent = (value) => `${Math.round(Number(value) * 100)}%`;
    return h(
      React.Fragment,
      null,
      h(
        "div",
        { className: "dbr-box" },
        h("div", { className: "dbr-section-title" }, shared.t("recent.settingsTitle")),
        h(ToggleRow, {
          label: shared.t("recent.enabled"),
          checked: rc.enabled !== false,
          onChange: (checked) => shared.setRecent({ enabled: checked }),
        }),
        h(SliderNumberRow, {
          label: shared.t("recent.limit"),
          min: 1,
          max: 100,
          step: 1,
          value: rc.limit,
          onInput: (value) => shared.setRecent({ limit: value }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("recent.limitHint")),
      ),
      h(RecentColorControl, null),
      h(
        "div",
        { className: "dbr-box" },
        h(
          "div",
          { className: "dbr-box-head" },
          h("div", { className: "dbr-section-title" }, shared.t("recent.appearanceTitle")),
          h(
            "button",
            {
              type: "button",
              className: "dbr-reset-btn",
              disabled: !appearanceModified,
              title: shared.t("recent.resetAppearance"),
              onClick: () => shared.setRecent({ ...defaults }),
            },
            h(shared.IconGlyph, { name: "rotate-ccw", size: 12, strokeWidth: 2 }),
            h("span", null, shared.t("recent.resetAppearance")),
          ),
        ),
        h(ToggleRow, {
          label: shared.t("recent.showIcon"),
          checked: rc.showIcon === true,
          onChange: (checked) => shared.setRecent({ showIcon: checked }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("recent.showIconHint")),
        h(
          "div",
          { className: "dbr-icon-subrows", "data-hidden": rc.showIcon === true ? "false" : "true" },
          h(IconPreview, { recent: rc, config }),
          h(PresetPills, null),
          h(SliderRow, {
            label: shared.t("recent.saturation"),
            min: 0,
            max: 2,
            step: 0.05,
            value: rc.iconSaturation,
            defaultValue: defaults.iconSaturation,
            format: percent,
            onInput: (value) => shared.setRecent({ iconSaturation: value }),
          }),
          h(SliderRow, {
            label: shared.t("recent.brightness"),
            min: 0.2,
            max: 2,
            step: 0.05,
            value: rc.iconBrightness,
            defaultValue: defaults.iconBrightness,
            format: percent,
            onInput: (value) => shared.setRecent({ iconBrightness: value }),
          }),
          h(SliderRow, {
            label: shared.t("recent.opacity"),
            min: 0.1,
            max: 1,
            step: 0.05,
            value: rc.iconOpacity,
            defaultValue: defaults.iconOpacity,
            format: percent,
            onInput: (value) => shared.setRecent({ iconOpacity: value }),
          }),
          h("div", { className: "dbr-divider" }),
          h(SliderRow, {
            label: shared.t("recent.iconSize"),
            min: 8,
            max: 20,
            step: 1,
            value: rc.iconSize,
            defaultValue: defaults.iconSize,
            format: (value) => `${value}px`,
            onInput: (value) => shared.setRecent({ iconSize: value }),
          }),
          h(SliderRow, {
            label: shared.t("recent.iconStroke"),
            min: 0.75,
            max: 3,
            step: 0.25,
            value: rc.iconStrokeWidth,
            defaultValue: defaults.iconStrokeWidth,
            format: (value) => Number(value).toFixed(2).replace(/\.00$/, ""),
            onInput: (value) => shared.setRecent({ iconStrokeWidth: value }),
          }),
          h("div", { className: "dbr-hint" }, shared.t("recent.resetHint")),
        ),
      ),
      h("div", { className: "dbr-hint" }, shared.t("recent.footerHint")),
    );
  }

  function SettingsBody(props) {
    return props.tab === "recent"
      ? h(RecentTab, null)
      : h(ProjectTab, {
        useWorkspaces: props.useWorkspaces,
        workspaceId: props.workspaceId,
        onWorkspaceChange: props.onWorkspaceChange,
      });
  }

  function SettingsPage(props) {
    const rail = shared.useRailState();
    const [tab, setTab] = React.useState("project");
    React.useEffect(() => {
      shared.reportClient("settings-render", { tab });
    }, []);
    return h(
      "div",
      { className: "dbr-page" },
      h(
        "div",
        { className: "dbr-page-inner" },
        h("h2", { className: "dbr-page-title" }, shared.t("panel.title")),
        h("p", { className: "dbr-page-subtitle" }, shared.t("panel.subtitle")),
        rail.error ? h("div", { className: "dbr-error" }, rail.error) : null,
        h(Tabs, { tab, onChange: setTab }),
        h(SettingsBody, {
          tab,
          useWorkspaces: props.useWorkspaces,
          workspaceId: null,
          onWorkspaceChange: null,
        }),
      ),
    );
  }

  function SettingsNavIcon(props) {
    return h(shared.IconGlyph, {
      name: "sliders-horizontal",
      size: props.size || 16,
      strokeWidth: 2,
    });
  }

  function DialogOverlay(props) {
    const rail = shared.useRailState();
    const dialog = rail.dialog;
    const panelRef = React.useRef(null);
    const [position, setPosition] = React.useState({ left: 0, top: 0 });

    const anchorX = dialog.anchor ? dialog.anchor.x : null;
    const anchorY = dialog.anchor ? dialog.anchor.y : null;

    React.useLayoutEffect(() => {
      if (!dialog.open) return;
      const clampPosition = () => {
        const margin = 12;
        const measured = panelRef.current ? panelRef.current.getBoundingClientRect() : null;
        const width = measured && measured.width > 0 ? measured.width : 368;
        const height = measured && measured.height > 0 ? measured.height : (dialog.tab === "project" ? 540 : 340);
        const vw = window.innerWidth || 1200;
        const vh = window.innerHeight || 800;
        let left = anchorX !== null ? anchorX : Math.max(margin, (vw - width) / 2);
        let top = anchorY !== null ? anchorY : Math.max(margin, Math.min(72, (vh - height) / 2));
        left = Math.max(margin, Math.min(left, Math.max(margin, vw - width - margin)));
        top = Math.max(margin, Math.min(top, Math.max(margin, vh - height - margin)));
        setPosition((prev) => (prev.left === Math.round(left) && prev.top === Math.round(top)
          ? prev
          : { left: Math.round(left), top: Math.round(top) }));
      };
      clampPosition();
      const raf = window.requestAnimationFrame(clampPosition);
      window.addEventListener("resize", clampPosition);
      let observer = null;
      if (panelRef.current && typeof window.ResizeObserver === "function") {
        observer = new window.ResizeObserver(clampPosition);
        observer.observe(panelRef.current);
      }
      return () => {
        window.cancelAnimationFrame(raf);
        window.removeEventListener("resize", clampPosition);
        if (observer) observer.disconnect();
      };
    }, [dialog.open, dialog.tab, anchorX, anchorY]);

    React.useEffect(() => {
      if (!dialog.open) return;
      shared.reportClient("dialog-open", {
        tab: dialog.tab,
        workspaceId: dialog.workspaceId || null,
        anchor: anchorX !== null && anchorY !== null ? { x: anchorX, y: anchorY } : null,
      });
      const timer = window.setTimeout(() => {
        if (panelRef.current) panelRef.current.focus({ preventScroll: true });
      }, 0);
      return () => window.clearTimeout(timer);
    }, [dialog.open, dialog.tab, dialog.workspaceId, anchorX, anchorY]);

    React.useEffect(() => {
      if (!dialog.open) return;
      const onKeyDown = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          shared.closeDialog();
        }
      };
      window.addEventListener("keydown", onKeyDown, true);
      return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [dialog.open]);

    if (!dialog.open) return null;

    return h(
      React.Fragment,
      null,
      h("div", {
        className: "dbr-backdrop",
        onPointerDown: (event) => {
          if (event.target === event.currentTarget) shared.closeDialog();
        },
      }),
      h(
        "div",
        {
          className: "dbr-dialog",
          role: "dialog",
          "aria-modal": "true",
          "aria-label": shared.t("panel.title"),
          tabIndex: -1,
          ref: panelRef,
          style: { left: `${position.left}px`, top: `${position.top}px` },
        },
        h(
          "div",
          { className: "dbr-dialog-head" },
          h(Tabs, { tab: dialog.tab, onChange: shared.setDialogTab }),
          h(
            "button",
            {
              type: "button",
              className: "dbr-close",
              title: shared.t("close"),
              "aria-label": shared.t("close"),
              onClick: shared.closeDialog,
            },
            h(shared.IconGlyph, { name: "x", size: 14, strokeWidth: 2 }),
          ),
        ),
        h(
          "div",
          { className: "dbr-body" },
          rail.error ? h("div", { className: "dbr-error" }, rail.error) : null,
          h(SettingsBody, {
            tab: dialog.tab,
            useWorkspaces: props.useWorkspaces,
            workspaceId: dialog.workspaceId,
            onWorkspaceChange: shared.setDialogWorkspace,
          }),
        ),
      ),
    );
  }

  const cleanups = [];
  const guarded = (label, register) => {
    try {
      const dispose = register();
      if (typeof dispose === "function") cleanups.push(dispose);
    } catch (error) {
      console.warn(`[dsh-better-rail] ${label} registration failed`, error);
    }
  };

  guarded("settings section", () => ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: "dsh-better-rail",
    order: 120,
    locale: shared.NS,
    label: () => shared.t("panel.title"),
    inject: () => ({ t: (key, params) => shared.t(key, params) }),
  }, SettingsPage)));

  guarded("settings icon", () => ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
    name: "settings.section.icon",
    id: "dsh-better-rail",
    order: 120,
    locale: shared.NS,
    label: () => shared.t("panel.title"),
  }, SettingsNavIcon)));

  guarded("settings dialog", () => ctx.slots.inject("shell.overlay", () => ctx.slots.register({
    name: "shell.overlay",
    id: "dsh-better-rail.dialog",
    order: 120,
    locale: shared.NS,
  }, DialogOverlay)));

  return function cleanupSettings() {
    for (const dispose of cleanups) {
      try {
        dispose();
      } catch (error) {
        console.warn("[dsh-better-rail] settings cleanup failed", error);
      }
    }
    cleanups.length = 0;
  };
}
