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

  const NAV_ITEMS = [
    { id: "project", icon: "palette", labelKey: "tab.project" },
    { id: "recent", icon: "clock", labelKey: "tab.recent" },
  ];

  function Switch(props) {
    return h("button", {
      type: "button",
      role: "switch",
      className: "dbr-switch",
      "aria-checked": props.checked ? "true" : "false",
      "aria-label": props.label,
      disabled: Boolean(props.disabled),
      onClick: () => props.onChange(!props.checked),
    });
  }

  function ToggleRow(props) {
    return h(
      "div",
      { className: "dbr-control-row", "data-disabled": props.disabled ? "true" : "false" },
      h("span", { className: "dbr-control-label", title: props.title }, props.label),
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
      if (!hasDefault || !modified || props.disabled) return;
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
    const [draft, setDraft] = React.useState(String(value));
    React.useEffect(() => { setDraft(String(value)); }, [value]);
    const clamp = (raw) => {
      const parsed = Number.parseInt(String(raw), 10);
      if (!Number.isFinite(parsed)) return value;
      return Math.min(props.max, Math.max(props.min, parsed));
    };
    const commit = () => {
      const next = clamp(draft);
      setDraft(String(next));
      if (next !== value) props.onInput(next);
    };
    const hasDefault = typeof props.defaultValue === "number" && Number.isFinite(props.defaultValue);
    const reset = () => {
      if (props.disabled || !hasDefault) return;
      if (value !== props.defaultValue) props.onInput(props.defaultValue);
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
          onDoubleClick: reset,
        }),
        h("input", {
          type: "number",
          className: "dbr-num",
          "data-modified": hasDefault && value !== props.defaultValue ? "true" : "false",
          min: props.min,
          max: props.max,
          step: props.step,
          value: draft,
          disabled: Boolean(props.disabled),
          onChange: (event) => setDraft(event.target.value),
          onBlur: commit,
          onKeyDown: (event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          },
        }),
      ),
    );
  }

  /** Section card with an optional header and right-side actions. */
  function Card(props) {
    return h(
      "div",
      { className: props.className ? `dbr-card ${props.className}` : "dbr-card" },
      (props.title || props.actions) ? h(
        "div",
        { className: "dbr-card-head" },
        props.title ? h("div", { className: "dbr-card-title" }, props.title) : null,
        props.actions ? h("div", { className: "dbr-card-actions" }, props.actions) : null,
      ) : null,
      h("div", { className: "dbr-card-body" }, props.children),
    );
  }

  /** Reusable swatch + native picker + hex row. Empty value means theme default. */
  function ColorRow(props) {
    const value = props.value || "";
    const [draft, setDraft] = React.useState(value);
    React.useEffect(() => { setDraft(value); }, [value]);
    const applyHex = () => {
      const raw = draft.trim();
      if (!raw) {
        props.onChange("");
        return;
      }
      const normalized = shared.normalizeHexColor(raw.startsWith("#") ? raw : `#${raw}`);
      if (normalized) props.onChange(normalized);
      else setDraft(value);
    };
    return h(
      "div",
      { className: "dbr-color-field" },
      h(
        "div",
        { className: "dbr-color-field-head" },
        h("span", { className: "dbr-field-label" }, props.label),
        value
          ? h("span", { className: "dbr-color-chip", style: { backgroundColor: value } })
          : h("span", { className: "dbr-color-chip dbr-color-chip-none" }),
      ),
      h(
        "div",
        { className: "dbr-color-row", role: "group", "aria-label": props.label },
        h("button", {
          type: "button",
          className: "dbr-swatch dbr-swatch-none",
          title: shared.t("recent.followTheme"),
          "data-color": "",
          "data-selected": value ? "false" : "true",
          onClick: () => props.onChange(""),
        }),
        COLOR_PRESETS.map((preset) => h("button", {
          key: preset,
          type: "button",
          className: "dbr-swatch",
          style: { backgroundColor: preset },
          title: preset,
          "data-color": preset,
          "data-selected": value === preset ? "true" : "false",
          onClick: () => props.onChange(preset),
        })),
        h("input", {
          type: "color",
          className: "dbr-color-native",
          title: shared.t("project.customColor"),
          value: value || "#60a5fa",
          onChange: (event) => props.onChange(event.target.value),
        }),
        h("input", {
          type: "text",
          className: "dbr-hex",
          spellCheck: false,
          maxLength: 7,
          placeholder: "#60a5fa",
          value: draft,
          "aria-label": shared.t("project.hex"),
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          },
          onBlur: applyHex,
        }),
      ),
    );
  }

  /** Compact segmented switch at the top of the panel (no side rail). */
  function SegmentedTabs(props) {
    return h(
      "div",
      { className: "dbr-seg", role: "tablist", "aria-label": shared.t("panel.title") },
      NAV_ITEMS.map((item) => h(
        "button",
        {
          key: item.id,
          type: "button",
          role: "tab",
          className: "dbr-seg-btn",
          "data-active": props.tab === item.id ? "true" : "false",
          "aria-selected": props.tab === item.id ? "true" : "false",
          onClick: () => props.onChange(item.id),
        },
        h(shared.IconGlyph, { name: item.icon, size: 14, strokeWidth: 2 }),
        h("span", null, shared.t(item.labelKey)),
      )),
    );
  }

  const EMPTY_WORKSPACES = { items: [] };
  function noopUseWorkspaces() {
    return EMPTY_WORKSPACES;
  }

  function ProjectPane(props) {
    const rail = shared.useRailState();
    const config = rail.config;
    const iconsEnabled = config.projectIcon.enabled !== false;
    const useWorkspaces = typeof props.useWorkspaces === "function" ? props.useWorkspaces : noopUseWorkspaces;
    const workspaceState = useWorkspaces((value) => value);
    const list = (workspaceState && workspaceState.items) || [];
    const [selected, setSelected] = React.useState(props.workspaceId || null);
    const [query, setQuery] = React.useState("");
    const [items, setItems] = React.useState([]);
    const [total, setTotal] = React.useState(0);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState(null);
    const querySeq = React.useRef(0);

    React.useEffect(() => {
      if (props.workspaceId) setSelected(props.workspaceId);
    }, [props.workspaceId]);

    React.useEffect(() => {
      if (!iconsEnabled) return;
      if (selected && list.some((workspace) => workspace.workspaceId === selected)) return;
      setSelected(list.length > 0 ? list[0].workspaceId : null);
    }, [list, selected, iconsEnabled]);

    const entry = selected ? config.projects[selected] || null : null;
    const iconName = selected ? shared.projectIconName(selected) : null;
    const color = entry && entry.color ? entry.color : "";

    React.useEffect(() => {
      if (!iconsEnabled) return;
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
    }, [query, iconsEnabled]);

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

    const masterCard = h(
      Card,
      null,
      h(ToggleRow, {
        label: shared.t("project.showWorkspaceIcons"),
        checked: iconsEnabled,
        onChange: (checked) => shared.setProjectIcon({ enabled: checked }),
      }),
      h("div", { className: "dbr-hint" }, shared.t("project.showWorkspaceIconsHint")),
    );

    if (!iconsEnabled) {
      return h(
        React.Fragment,
        null,
        masterCard,
        h("div", { className: "dbr-note" }, shared.t("project.iconsOffNote")),
      );
    }

    const target = selected ? list.find((workspace) => workspace.workspaceId === selected) : null;
    const strokeWidth = config.projectIcon.strokeWidth;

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
            size: 18,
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
          title: shared.t("project.resetHint"),
          onClick: () => selected && shared.resetProject(selected),
        },
        h(shared.IconGlyph, { name: "rotate-ccw", size: 12, strokeWidth: 2 }),
        h("span", null, shared.t("project.reset")),
      ),
    );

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
      query
        ? h("button", {
          type: "button",
          className: "dbr-search-clear",
          title: shared.t("project.clearSearch"),
          "aria-label": shared.t("project.clearSearch"),
          onClick: () => setQuery(""),
        }, h(shared.IconGlyph, { name: "x", size: 12, strokeWidth: 2 }))
        : null,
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

    return h(
      React.Fragment,
      null,
      masterCard,
      h(
        Card,
        { title: shared.t("project.iconAndColor") },
        targetBar,
        selected
          ? h(ColorRow, {
            label: shared.t("project.color"),
            value: color,
            onChange: (next) => shared.setProject(selected, { color: next || null }),
          })
          : null,
      ),
      h(
        Card,
        { title: shared.t("project.pickIcon") },
        error ? h("div", { className: "dbr-error" }, error) : null,
        searchWrap,
        selected
          ? h("div", { className: "dbr-grid" }, cells)
          : h("div", { className: "dbr-grid-empty" }, shared.t("project.none")),
      ),
      h(
        Card,
        { title: shared.t("project.globalStyleTitle") },
        h(SliderRow, {
          label: shared.t("project.size"),
          min: 10,
          max: 24,
          step: 1,
          value: config.projectIcon.size,
          defaultValue: 16,
          format: (value) => `${value}px`,
          onInput: (value) => shared.setProjectIcon({ size: value }),
        }),
        h(SliderRow, {
          label: shared.t("project.stroke"),
          min: 0.75,
          max: 3,
          step: 0.25,
          value: config.projectIcon.strokeWidth,
          defaultValue: 2.25,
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

  function PresetPills(props) {
    const rc = props.recent;
    const defaults = shared.RECENT_ICON_DEFAULTS;
    const sat = typeof rc.iconSaturation === "number" ? rc.iconSaturation : defaults.iconSaturation;
    const bri = typeof rc.iconBrightness === "number" ? rc.iconBrightness : defaults.iconBrightness;
    return h(
      "div",
      { className: "dbr-preset-row", role: "group", "aria-label": shared.t("recent.presetsLabel") },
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

  function RecentPane() {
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
        Card,
        { title: shared.t("recent.previewTitle"), className: "dbr-card-preview" },
        h(IconPreview, { recent: rc, config }),
      ),
      h(
        Card,
        { title: shared.t("recent.settingsTitle") },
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
          defaultValue: 50,
          onInput: (value) => shared.setRecent({ limit: value }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("recent.limitHint")),
      ),
      h(
        Card,
        { title: shared.t("recent.colorTitle") },
        h(ColorRow, {
          label: shared.t("recent.color"),
          value: rc.textColor || "",
          onChange: (next) => shared.setRecent({ textColor: next || null }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("recent.colorHint")),
      ),
      h(
        Card,
        {
          title: shared.t("recent.appearanceTitle"),
          actions: h(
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
        },
        h(ToggleRow, {
          label: shared.t("recent.showIcon"),
          checked: rc.showIcon === true,
          onChange: (checked) => shared.setRecent({ showIcon: checked }),
        }),
        h("div", { className: "dbr-hint" }, shared.t("recent.showIconHint")),
        h(
          "div",
          { className: "dbr-icon-subrows", "data-hidden": rc.showIcon === true ? "false" : "true" },
          h("div", { className: "dbr-field-label" }, shared.t("recent.presetsLabel")),
          h(PresetPills, { recent: rc }),
          h("div", { className: "dbr-divider" }),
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

  function PaneContent(props) {
    return props.tab === "recent"
      ? h(RecentPane, null)
      : h(ProjectPane, {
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
    }, [tab]);
    return h(
      "div",
      { className: "dbr-page" },
      h(
        "div",
        { className: "dbr-page-inner" },
        h("h2", { className: "dbr-page-title" }, shared.t("panel.title")),
        h("p", { className: "dbr-page-subtitle" }, shared.t("panel.subtitle")),
        h("div", null, h(SegmentedTabs, { tab, onChange: setTab })),
        rail.error ? h("div", { className: "dbr-error" }, rail.error) : null,
        h(
          "div",
          { className: "dbr-pane" },
          h(PaneContent, {
            tab,
            useWorkspaces: props.useWorkspaces,
            workspaceId: null,
            onWorkspaceChange: null,
          }),
        ),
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

  /* ------------------------------------------------------------------ */
  /* floating modeless panel                                             */
  /* ------------------------------------------------------------------ */

  function captionInset() {
    try {
      const root = document.documentElement;
      if (root.hasAttribute("data-windows-titlebar") && !root.hasAttribute("data-fullscreen")) {
        const raw = root.style.getPropertyValue("--dsh-windows-titlebar-height")
          || window.getComputedStyle(root).getPropertyValue("--dsh-windows-titlebar-height");
        const parsed = Number.parseFloat(raw);
        return (Number.isFinite(parsed) && parsed > 0 ? parsed : 32);
      }
      if (root.getAttribute("data-platform") === "darwin" && !root.hasAttribute("data-fullscreen")) return 28;
    } catch {
      /* ignore */
    }
    return 0;
  }

  /**
   * Sidebar rectangle used for default placement. DSH's own stable markers
   * (`data-sidebar-scrollport`, `data-sidebar-workspace-header`) are matched
   * first, then the outermost ancestor whose right edge aligns with them is
   * taken as the sidebar column.
   */
  function findSidebarRect() {
    try {
      if (typeof document === "undefined") return null;
      const marker = document.querySelector("[data-sidebar-scrollport]")
        || document.querySelector("[data-sidebar-workspace-header]");
      if (!marker) return null;
      let node = marker;
      let rect = node.getBoundingClientRect();
      const maxWidth = (window.innerWidth || 1200) * 0.75;
      while (node.parentElement) {
        const parentRect = node.parentElement.getBoundingClientRect();
        if (parentRect.width < rect.width || parentRect.width > maxWidth) break;
        if (Math.abs(parentRect.right - rect.right) > 2) break;
        node = node.parentElement;
        rect = parentRect;
      }
      return rect.width >= 40 && rect.height > 40 ? rect : null;
    } catch {
      return null;
    }
  }

  function clampPosition(x, y, width, height) {
    const margin = 12;
    const minTop = captionInset() + margin;
    const vw = window.innerWidth || 1200;
    const vh = window.innerHeight || 800;
    const maxLeft = Math.max(margin, vw - width - margin);
    const maxTop = Math.max(minTop, vh - height - margin);
    return {
      left: Math.round(Math.max(margin, Math.min(x, maxLeft))),
      top: Math.round(Math.max(minTop, Math.min(y, maxTop))),
    };
  }

  function clampSize(width, height, left) {
    const margin = 12;
    const vw = window.innerWidth || 1200;
    const vh = window.innerHeight || 800;
    const maxW = Math.max(240, Math.min(760, vw - left - margin));
    const minW = Math.min(MIN_PANEL_SIZE.width, maxW);
    const maxH = Math.max(220, vh - captionInset() - 2 * margin);
    const minH = Math.min(MIN_PANEL_SIZE.height, maxH);
    return {
      width: Math.round(Math.max(minW, Math.min(maxW, width))),
      height: Math.round(Math.max(minH, Math.min(maxH, height))),
    };
  }

  const DEFAULT_PANEL_SIZE = { width: 480, height: 640 };
  const MIN_PANEL_SIZE = { width: 340, height: 300 };
  const BOUNDS_KEY = "dbr-panel-bounds-v1";

  function readSavedBounds() {
    try {
      const raw = window.localStorage.getItem(BOUNDS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      const pos = parsed.pos && Number.isFinite(parsed.pos.x) && Number.isFinite(parsed.pos.y)
        ? { x: parsed.pos.x, y: parsed.pos.y }
        : null;
      const size = parsed.size && Number.isFinite(parsed.size.width) && Number.isFinite(parsed.size.height)
        ? { width: parsed.size.width, height: parsed.size.height }
        : null;
      return pos || size ? { pos, size } : null;
    } catch {
      return null;
    }
  }

  function writeSavedBounds(pos, size) {
    try {
      window.localStorage.setItem(BOUNDS_KEY, JSON.stringify({ pos, size }));
    } catch {
      /* storage unavailable: in-session position still applies */
    }
  }

  /**
   * Fixed default placement beside the sidebar: right edge + 8px, top at 18%
   * of viewport height (below the OS caption strip) and height ~62% of the
   * viewport, matching the arranged layout. Never tied to the click position.
   */
  function computeDefaultBounds() {
    const margin = 12;
    const minTop = captionInset() + margin;
    const vw = window.innerWidth || 1200;
    const vh = window.innerHeight || 800;
    const sidebar = findSidebarRect();
    const left = sidebar
      ? Math.round(sidebar.right + 8)
      : Math.round((vw - DEFAULT_PANEL_SIZE.width) / 2);
    const top = Math.max(minTop, Math.round(vh * 0.18));
    const maxH = Math.max(MIN_PANEL_SIZE.height, vh - margin - top);
    const height = Math.min(Math.max(MIN_PANEL_SIZE.height, Math.round(vh * 0.62)), maxH);
    const size = clampSize(DEFAULT_PANEL_SIZE.width, height, left);
    return { pos: clampPosition(left, top, size.width, size.height), size };
  }

  /**
   * Non-modal floating settings panel:
   * - no full-window backdrop, so the OS caption strip and the sidebar stay
   *   interactive while settings are open;
   * - default placement hugs the right edge of the sidebar;
   * - draggable by its title bar and resizable from the bottom-right corner;
   * - switching tabs, window zoom and content resize never reset a moved panel;
   * - Escape or the close button dismisses it; the Recent gear toggles it.
   */
  function DialogOverlay(props) {
    const rail = shared.useRailState();
    const dialog = rail.dialog;
    const panelRef = React.useRef(null);
    const dragRef = React.useRef(null);
    const [position, setPosition] = React.useState({ left: 0, top: 0 });
    const positionRef = React.useRef(position);
    positionRef.current = position;
    const [size, setSize] = React.useState(DEFAULT_PANEL_SIZE);
    const sizeRef = React.useRef(size);
    sizeRef.current = size;
    const [dragging, setDragging] = React.useState(false);
    const wasOpenRef = React.useRef(false);

    const anchorX = dialog.anchor ? dialog.anchor.x : null;
    const anchorY = dialog.anchor ? dialog.anchor.y : null;

    // Initial placement runs once per open transition — not on tab switches
    // and not tied to where it was invoked. Reuses the user's last fixed
    // bounds (persisted in localStorage); first open uses the default dock.
    React.useLayoutEffect(() => {
      if (dialog.open && !wasOpenRef.current) {
        const defaults = computeDefaultBounds();
        const saved = readSavedBounds();
        const baseSize = dialog.size || (saved && saved.size) || defaults.size;
        const baseLeft = (saved && saved.pos) ? saved.pos.x : defaults.pos.left;
        const nextSize = clampSize(baseSize.width, baseSize.height, baseLeft);
        const nextPos = dialog.pos
          ? clampPosition(dialog.pos.x, dialog.pos.y, nextSize.width, nextSize.height)
          : ((saved && saved.pos)
            ? clampPosition(saved.pos.x, saved.pos.y, nextSize.width, nextSize.height)
            : defaults.pos);
        sizeRef.current = nextSize;
        setSize(nextSize);
        positionRef.current = nextPos;
        setPosition(nextPos);
      }
      wasOpenRef.current = dialog.open;
    }, [dialog.open]);

    // Window resize / zoom: keep current position and size, only clamp into view.
    React.useEffect(() => {
      if (!dialog.open) return;
      const reclamp = () => {
        const cur = positionRef.current;
        const sz = sizeRef.current;
        const nextSize = clampSize(sz.width, sz.height, cur.left);
        const nextPos = clampPosition(cur.left, cur.top, nextSize.width, nextSize.height);
        if (nextSize.width !== sz.width || nextSize.height !== sz.height) {
          sizeRef.current = nextSize;
          setSize(nextSize);
        }
        if (nextPos.left !== cur.left || nextPos.top !== cur.top) {
          positionRef.current = nextPos;
          setPosition(nextPos);
        }
      };
      window.addEventListener("resize", reclamp);
      return () => {
        window.removeEventListener("resize", reclamp);
      };
    }, [dialog.open]);

    React.useEffect(() => {
      if (!dialog.open) return;
      shared.reportClient("dialog-open", {
        tab: dialog.tab,
        workspaceId: dialog.workspaceId || null,
        modeless: true,
      });
      // Keep the store's position/size in sync with restored fixed bounds.
      shared.setDialogSize(sizeRef.current);
      shared.setDialogPos({ x: positionRef.current.left, y: positionRef.current.top });
      const timer = window.setTimeout(() => {
        if (panelRef.current) panelRef.current.focus({ preventScroll: true });
      }, 0);
      return () => window.clearTimeout(timer);
    }, [dialog.open]);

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

    // Release body user-select if the panel closes mid-drag.
    React.useEffect(() => () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    }, []);

    if (!dialog.open) return null;

    const onDragStart = (event) => {
      if (event.button !== 0) return;
      if (event.target && typeof event.target.closest === "function" && event.target.closest("button")) return;
      event.preventDefault();
      event.stopPropagation();
      const el = panelRef.current;
      const rect = el ? el.getBoundingClientRect() : null;
      const width = rect && rect.width > 0 ? rect.width : 640;
      const height = rect && rect.height > 0 ? rect.height : 560;
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        left: position.left,
        top: position.top,
        width,
        height,
      };
      setDragging(true);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "grabbing";

      const onMove = (moveEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = moveEvent.clientX - drag.startX;
        const dy = moveEvent.clientY - drag.startY;
        const next = clampPosition(drag.left + dx, drag.top + dy, drag.width, drag.height);
        setPosition((prev) => (prev.left === next.left && prev.top === next.top ? prev : next));
        positionRef.current = next;
      };
      const onEnd = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        const wasDragging = Boolean(dragRef.current);
        dragRef.current = null;
        setDragging(false);
        if (wasDragging) {
          const current = positionRef.current;
          shared.setDialogPos({ x: current.left, y: current.top });
          writeSavedBounds({ x: current.left, y: current.top }, sizeRef.current);
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    };

    const CURSORS = {
      n: "ns-resize",
      s: "ns-resize",
      e: "ew-resize",
      w: "ew-resize",
      se: "nwse-resize",
      nw: "nwse-resize",
      ne: "nesw-resize",
      sw: "nesw-resize",
    };

    const onResizeStart = (mode, cursor, event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const start = {
        startX: event.clientX,
        startY: event.clientY,
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        left: positionRef.current.left,
        top: positionRef.current.top,
      };
      document.body.style.userSelect = "none";
      document.body.style.cursor = cursor;
      setDragging(true);

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - start.startX;
        const dy = moveEvent.clientY - start.startY;
        const margin = 12;
        const minTop = captionInset() + margin;
        const vw = window.innerWidth || 1200;
        const vh = window.innerHeight || 800;
        const minW = Math.min(MIN_PANEL_SIZE.width, vw - margin * 2);
        const minH = Math.min(MIN_PANEL_SIZE.height, vh - minTop - margin);
        const right = start.left + start.width;
        const bottom = start.top + start.height;

        let nextW = start.width;
        let nextH = start.height;
        let nextLeft = start.left;
        let nextTop = start.top;

        if (mode.includes("e")) {
          nextW = Math.max(minW, Math.min(Math.min(760, vw - start.left - margin), start.width + dx));
        }
        if (mode.includes("w")) {
          nextLeft = Math.max(margin, Math.min(right - minW, start.left + dx));
          nextW = right - nextLeft;
        }
        if (mode.includes("s")) {
          nextH = Math.max(minH, Math.min(vh - start.top - margin, start.height + dy));
        }
        if (mode.includes("n")) {
          nextTop = Math.max(minTop, Math.min(bottom - minH, start.top + dy));
          nextH = bottom - nextTop;
        }

        const nextSize = { width: Math.round(nextW), height: Math.round(nextH) };
        const nextPos = { left: Math.round(nextLeft), top: Math.round(nextTop) };
        sizeRef.current = nextSize;
        setSize(nextSize);
        positionRef.current = nextPos;
        setPosition(nextPos);
      };
      const onEnd = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        setDragging(false);
        shared.setDialogSize(sizeRef.current);
        const p = positionRef.current;
        shared.setDialogPos({ x: p.left, y: p.top });
        writeSavedBounds({ x: p.left, y: p.top }, sizeRef.current);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    };

    const resetPosition = () => {
      const defaults = computeDefaultBounds();
      positionRef.current = defaults.pos;
      setPosition(defaults.pos);
      sizeRef.current = defaults.size;
      setSize(defaults.size);
      shared.setDialogSize(defaults.size);
      shared.setDialogPos({ x: defaults.pos.left, y: defaults.pos.top });
      writeSavedBounds({ x: defaults.pos.left, y: defaults.pos.top }, defaults.size);
    };

    const edgeHandles = ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((mode) => h("div", {
      key: `rz-${mode}`,
      className: mode === "se" ? "dbr-rz dbr-rz-se dbr-resize-grip" : `dbr-rz dbr-rz-${mode}`,
      style: { cursor: CURSORS[mode] },
      title: shared.t("panel.resizeHint"),
      onPointerDown: (event) => onResizeStart(mode, CURSORS[mode], event),
      onDoubleClick: mode === "se" ? () => {
        const defaults = computeDefaultBounds();
        sizeRef.current = defaults.size;
        setSize(defaults.size);
        shared.setDialogSize(defaults.size);
        writeSavedBounds({ x: positionRef.current.left, y: positionRef.current.top }, defaults.size);
      } : undefined,
    }));

    return h(
      "div",
      {
        className: "dbr-dialog dbr-overlay-panel",
        "data-dragging": dragging ? "true" : "false",
        role: "dialog",
        "aria-modal": "false",
        "aria-label": shared.t("panel.title"),
        tabIndex: -1,
        ref: panelRef,
        "data-dsh-plugin": "better-rail",
        style: {
          left: `${position.left}px`,
          top: `${position.top}px`,
          width: `${size.width}px`,
          height: `${size.height}px`,
        },
      },
      h(
        "div",
        {
          className: "dbr-titlebar",
          onPointerDown: onDragStart,
          onDoubleClick: (event) => {
            if (event.target && typeof event.target.closest === "function" && event.target.closest("button")) return;
            resetPosition();
          },
          title: shared.t("panel.dragHint"),
        },
        h("span", { className: "dbr-titlebar-mark", "aria-hidden": "true" },
          h(shared.IconGlyph, { name: "sliders-horizontal", size: 14, strokeWidth: 2 })),
        h("span", { className: "dbr-titlebar-title" }, shared.t("panel.title")),
        h("span", { className: "dbr-titlebar-spacer" }),
        h(
          "button",
          {
            type: "button",
            className: "dbr-titlebar-btn",
            title: shared.t("panel.resetPosition"),
            onClick: resetPosition,
          },
          shared.t("panel.centerShort"),
        ),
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
        { className: "dbr-seg-bar" },
        h(SegmentedTabs, {
          tab: dialog.tab,
          onChange: (tab) => {
            if (tab !== dialog.tab) shared.setDialogTab(tab);
          },
        }),
      ),
      h(
        "div",
        { className: "dbr-pane dbr-pane-scroll" },
        rail.error ? h("div", { className: "dbr-error" }, rail.error) : null,
        h(PaneContent, {
          tab: dialog.tab,
          useWorkspaces: props.useWorkspaces,
          workspaceId: dialog.workspaceId,
          onWorkspaceChange: shared.setDialogWorkspace,
        }),
      ),
      edgeHandles,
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
