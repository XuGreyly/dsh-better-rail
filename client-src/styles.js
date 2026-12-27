return `
/* Styles for dsh-better-rail. Every class is prefixed dbr-; colors ride the
   host theme tokens, literal colors appear only in artwork. */

.dbr-recent-mount {
  flex: none;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding-bottom: 16px;
}

.dbr-recent {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin-top: 4px;
  padding: 6px 0 2px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
}

.dbr-recent-mount .dbr-recent {
  margin-top: 2px;
  padding: 6px 0 0;
}

/* Collapsible Workspaces section & unified sidebar scrolling */

[data-dbr-ws-header="1"]:not(:has([class*="searchExpanded"])) {
  cursor: pointer;
}

@media (hover: hover) {
  [data-dbr-ws-header="1"]:not(:has([class*="searchExpanded"])):not(:has(button:hover)):hover {
    background-color: var(--dsw-alias-interactive-bg-hover);
  }
}

[data-dbr-ws-toggle="1"] {
  display: inline-flex !important;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  user-select: none;
}

[data-dbr-ws-toggle="1"]:not([class*="sectionLabelHidden"]) {
  max-width: 55% !important;
}

[data-dbr-ws-toggle="1"]:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
  border-radius: var(--dsw-radius-sm);
}

[data-dbr-ws-toggle="1"]::after {
  content: "";
  flex: none;
  width: 12px;
  height: 12px;
  background-color: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") no-repeat center / contain;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") no-repeat center / contain;
  transition: transform 150ms var(--ds-ease-in-out);
  transform: rotate(90deg);
}

[data-dbr-ws-toggle="1"][data-dbr-ws-collapsed="true"]::after {
  transform: rotate(0deg);
}

[data-dbr-ws-toggle="1"][class*="sectionLabelHidden"]::after {
  display: none;
}

[data-dbr-ws-root="1"][data-dbr-ws-collapsed="true"]:not([class*="rail"]):not(:has([class*="searchExpanded"])) > [data-sidebar-list-area] {
  display: none !important;
}

[data-dbr-ws-root="1"][data-dbr-recent-attached="1"]:not([class*="rail"]):not(:has([class*="searchExpanded"])) {
  max-height: none !important;
}

[data-dbr-ws-root="1"][data-dbr-recent-attached="1"]:not([class*="rail"]):not(:has([class*="searchExpanded"])) > [data-sidebar-list-area] {
  overflow-y: visible !important;
  scrollbar-gutter: auto !important;
}

[data-dbr-ws-root="1"][data-dbr-recent-attached="1"]:not([class*="rail"]):not(:has([class*="searchExpanded"])) > [data-sidebar-list-area] [class*="list"] {
  padding-bottom: 6px;
}

[data-dbr-region="1"]:has([class*="searchExpanded"]) > .dbr-recent-mount {
  display: none !important;
}

[data-sidebar-scrollport][data-dbr-unified-scroll="1"] {
  scrollbar-width: thin;
  scrollbar-color: var(--dsh-scrollbar-thumb, transparent) transparent;
}

[data-sidebar-scrollport][data-dbr-unified-scroll="1"]::-webkit-scrollbar {
  display: block !important;
  width: var(--dsh-scrollbar-width, 6px);
}

[data-sidebar-scrollport][data-dbr-unified-scroll="1"]::-webkit-scrollbar-track {
  background: transparent;
}

[data-sidebar-scrollport][data-dbr-unified-scroll="1"]::-webkit-scrollbar-thumb {
  background: var(--dsh-scrollbar-thumb, transparent);
  border-radius: 999px;
}

[data-sidebar-scrollport][data-dbr-unified-scroll="1"]::-webkit-scrollbar-thumb:hover {
  background: var(--dsh-scrollbar-thumb-hover, var(--dsh-scrollbar-thumb, transparent));
}

.dbr-recent-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  padding: 0 4px 0 12px;
  box-sizing: border-box;
  border-radius: var(--dsw-radius-md);
  color: var(--dsw-alias-label-tertiary);
}

@media (hover: hover) {
  .dbr-recent-head:hover {
    background-color: var(--dsw-alias-interactive-bg-hover);
  }
}

.dbr-recent-toggle {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}

.dbr-recent-toggle:focus-visible,
.dbr-recent-gear:focus-visible,
.dbr-recent-more:focus-visible,
.dbr-recent-item:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

.dbr-recent-label {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.dbr-recent-chevron {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 150ms var(--ds-ease-in-out);
  transform: rotate(0deg);
}

[data-dbr-collapsed="false"] .dbr-recent-chevron {
  transform: rotate(90deg);
}

.dbr-recent-gear {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  opacity: 0;
  transition: opacity 120ms var(--ds-ease-in-out);
}

.dbr-recent-head:hover .dbr-recent-gear,
.dbr-recent-gear:focus-visible {
  opacity: 1;
}

@media (hover: hover) {
  .dbr-recent-gear:hover {
    background-color: var(--dsw-alias-interactive-bg-hover-solid);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-recent-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-height: min(32vh, 280px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 0 0;
}

.dbr-recent-mount .dbr-recent-list {
  max-height: none;
  overflow-y: visible;
}

.dbr-recent-empty {
  padding: 6px 12px 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dbr-recent-item {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  min-width: 0;
  padding: 0 8px 0 12px;
  box-sizing: border-box;
  border-radius: var(--dsw-radius-md);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 18px;
  text-decoration: none;
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-recent-item:hover {
    background-color: var(--dsw-alias-interactive-bg-hover);
  }
}

.dbr-recent-item[data-active="true"] {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

.dbr-recent-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}

.dbr-recent-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.dbr-recent-meta {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dbr-recent-running {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary);
  animation: dbr-pulse 1.6s ease-in-out infinite;
}

@keyframes dbr-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.dbr-recent-more {
  flex: none;
  align-self: flex-start;
  margin: 2px 0 0 12px;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-recent-more:hover {
    background-color: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

/* ------------------------------------------------------------------ */
/* settings shell & modeless floating panel                            */
/* ------------------------------------------------------------------ */

/*
 * Non-modal floating panel. There is deliberately no full-window backdrop:
 * the Windows caption strip stays exposed so the window can still be moved,
 * and clicks outside the panel reach the sidebar so changes can be previewed
 * live. -webkit-app-region: no-drag keeps Chromium's native window dragging
 * from hijacking the panel's own title-bar drag.
 */
.dbr-dialog {
  position: fixed;
  z-index: 90;
  display: flex;
  flex-direction: column;
  width: min(460px, calc(100vw - 24px));
  height: min(560px, calc(100vh - var(--dsh-windows-titlebar-height, 0px) - 24px));
  min-height: 320px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - var(--dsh-windows-titlebar-height, 0px) - 24px);
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 12px;
  box-shadow: 0 18px 52px rgba(0, 0, 0, 0.3), 0 2px 8px rgba(0, 0, 0, 0.14);
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  pointer-events: auto;
  -webkit-app-region: no-drag !important;
  outline: none;
}

.dbr-titlebar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 10px 0 14px;
  box-sizing: border-box;
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
  cursor: grab;
  user-select: none;
  touch-action: none;
  -webkit-app-region: no-drag !important;
}

.dbr-dialog[data-dragging="true"] {
  user-select: none;
}

.dbr-dialog[data-dragging="true"] .dbr-titlebar {
  cursor: grabbing;
}

.dbr-titlebar-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-state-business-primary);
}

.dbr-titlebar-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
}

.dbr-titlebar-spacer {
  flex: 1;
}

.dbr-titlebar-btn {
  height: 24px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-titlebar-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-seg-bar {
  flex: none;
  display: flex;
  align-items: center;
  padding: 10px 12px 0;
}

.dbr-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
}

.dbr-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms var(--ds-ease-in-out, ease), color 120ms var(--ds-ease-in-out, ease);
}

@media (hover: hover) {
  .dbr-seg-btn:hover {
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-seg-btn[data-active="true"],
.dbr-seg-btn[data-active="true"]:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.dbr-seg-btn[data-active="true"] .dbr-icon {
  color: var(--dsw-alias-state-business-primary);
}

.dbr-seg-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

.dbr-rz {
  position: absolute;
  z-index: 6;
  touch-action: none;
  -webkit-app-region: no-drag;
  user-select: none;
}

.dbr-rz-n { top: 0; left: 14px; right: 14px; height: 5px; }
.dbr-rz-s { bottom: 0; left: 14px; right: 14px; height: 6px; }
.dbr-rz-e { right: 0; top: 14px; bottom: 14px; width: 5px; }
.dbr-rz-w { left: 0; top: 14px; bottom: 14px; width: 5px; }
.dbr-rz-ne { top: 0; right: 0; width: 14px; height: 14px; z-index: 7; }
.dbr-rz-nw { top: 0; left: 0; width: 14px; height: 14px; z-index: 7; }
.dbr-rz-sw { bottom: 0; left: 0; width: 14px; height: 14px; z-index: 7; }

.dbr-resize-grip {
  bottom: 0;
  right: 0;
  width: 22px;
  height: 22px;
  z-index: 8;
  background:
    linear-gradient(
      135deg,
      transparent 0 55%,
      var(--dsw-alias-border-l3) 55% 62%,
      transparent 62% 74%,
      var(--dsw-alias-border-l3) 74% 81%,
      transparent 81%
  );
}

@media (hover: hover) {
  .dbr-rz-n:hover,
  .dbr-rz-s:hover,
  .dbr-rz-w:hover,
  .dbr-rz-e:hover {
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent);
  }
  .dbr-resize-grip:hover {
    background:
      linear-gradient(
        135deg,
        transparent 0 55%,
        var(--dsw-alias-label-tertiary) 55% 62%,
        transparent 62% 74%,
        var(--dsw-alias-label-tertiary) 74% 81%,
        transparent 81%
      );
  }
}

.dbr-pane {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dbr-pane-scroll {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px 12px 16px;
}

.dbr-card {
  display: flex;
  flex-direction: column;
  padding: 11px 12px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg, 10px);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
}

.dbr-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 22px;
  margin-bottom: 10px;
}

.dbr-card-title {
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.dbr-card-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dbr-card-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* Live preview stays pinned at the top of the scrolling pane. */
.dbr-card-preview {
  position: sticky;
  top: 0;
  z-index: 4;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.dbr-note {
  padding: 14px;
  border: 0.5px dashed var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg, 10px);
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dbr-color-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dbr-color-field-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dbr-field-label {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}

.dbr-color-chip {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l3);
}

.dbr-color-chip-none {
  background: transparent;
}

.dbr-search-clear {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-search-clear:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-close:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-close:focus-visible,
.dbr-titlebar-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* embedded settings page */

.dbr-page {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  padding: 20px 24px 40px;
}

.dbr-page-inner {
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dbr-page-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  color: var(--dsw-alias-label-primary);
}

.dbr-page-subtitle {
  margin: -6px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

/* ------------------------------------------------------------------ */
/* controls                                                            */
/* ------------------------------------------------------------------ */

.dbr-section-title {
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

.dbr-target-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dbr-target-info {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dbr-target-preview {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}

.dbr-target-name {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  line-height: 20px;
}

.dbr-select {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-button-floating-fill);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
}

.dbr-btn-ghost {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.dbr-btn-ghost:disabled {
  opacity: 0.4;
  cursor: default;
}

@media (hover: hover) {
  .dbr-btn-ghost:not(:disabled):hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-btn-primary {
  flex: none;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-button-contrast-fill);
  color: var(--dsw-alias-label-primary-inverted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.dbr-color-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.dbr-swatch {
  flex: none;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l3);
  cursor: pointer;
}

.dbr-swatch[data-selected="true"] {
  border-color: var(--dsw-alias-select-border, var(--dsw-alias-label-primary));
}

.dbr-swatch-none {
  position: relative;
  background: transparent;
  overflow: hidden;
}

.dbr-swatch-none::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(
    to top left,
    transparent calc(50% - 1px),
    var(--dsw-alias-state-error-primary) calc(50% - 1px),
    var(--dsw-alias-state-error-primary) calc(50% + 1px),
    transparent calc(50% + 1px)
  );
}

.dbr-color-native {
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  cursor: pointer;
}

.dbr-hex {
  flex: none;
  width: 76px;
  height: 24px;
  padding: 0 6px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-family: var(--ds-font-family-code);
  font-size: 11px;
  outline: none;
}

.dbr-hex:focus-visible,
.dbr-search-input:focus-visible,
.dbr-num:focus-visible,
.dbr-select:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

.dbr-search-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
}

.dbr-search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  outline: none;
}

.dbr-search-count {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dbr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(34px, 1fr));
  gap: 3px;
  max-height: 236px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
}

.dbr-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-cell:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-cell[data-selected="true"] {
  border-color: var(--dsw-alias-select-border, var(--dsw-alias-state-business-primary));
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-state-business-primary);
}

.dbr-cell:focus-visible,
.dbr-swatch:focus-visible,
.dbr-btn-primary:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

.dbr-grid-empty {
  grid-column: 1 / -1;
  padding: 12px 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  text-align: center;
}

.dbr-load-more {
  grid-column: 1 / -1;
  height: 28px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

@media (hover: hover) {
  .dbr-load-more:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-control-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
}

.dbr-control-label {
  flex: none;
  width: 96px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.dbr-control-row[data-disabled="true"] {
  opacity: 0.45;
}

.dbr-slider-group {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dbr-slider {
  flex: 1;
  min-width: 0;
  height: 4px;
  margin: 0;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}

.dbr-val {
  flex: none;
  min-width: 38px;
  font-family: var(--ds-font-family-code);
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  text-align: right;
}

.dbr-num {
  flex: none;
  width: 56px;
  height: 24px;
  padding: 0 4px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  outline: none;
}

.dbr-switch {
  position: relative;
  flex: none;
  width: 34px;
  height: 20px;
  margin-left: auto;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-border-l4);
  cursor: pointer;
  transition: background-color 140ms var(--ds-ease-in-out);
}

.dbr-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transition: transform 140ms var(--ds-ease-in-out);
}

.dbr-switch[aria-checked="true"] {
  background: var(--dsw-alias-state-business-primary);
}

.dbr-switch[aria-checked="true"]::after {
  transform: translateX(14px);
}

.dbr-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dbr-icon-subrows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 2px;
}

.dbr-icon-subrows[data-hidden="true"] {
  display: none;
}

.dbr-reset-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.dbr-reset-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

@media (hover: hover) {
  .dbr-reset-btn:not(:disabled):hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dbr-preview-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
}

.dbr-preview-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dbr-preview-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}

.dbr-preview-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
}

.dbr-preview-time {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dbr-preview-strip {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dbr-preview-label {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dbr-preview-chips {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dbr-preview-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dbr-preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dbr-preset-pill {
  height: 24px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.dbr-preset-pill[data-active="true"] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-state-business-primary);
}

.dbr-val[data-modified="true"],
.dbr-num[data-modified="true"] {
  color: var(--dsw-alias-state-business-primary);
}

.dbr-divider {
  height: 1px;
  margin: 2px 0;
  background: var(--dsw-alias-border-l3);
}

.dbr-error {
  padding: 8px 10px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover-danger);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}

.dbr-hint {
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

/* workspace row decoration (native WorkspaceBrowser only) */

[data-dbr-folder-host] > :not(.dbr-workspace-icon) {
  display: none !important;
}

/* Native rows: the icon sits beside the folder cell as a sibling, and the
   cell itself is hidden. Theme plugins such as dsh-claude-style already hide
   the cell with display:none, which used to hide an icon mounted inside it. */
[data-dbr-folder-host="sibling"] {
  display: none !important;
}

.dbr-workspace-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  min-height: 16px;
  flex: none;
}


@media (prefers-reduced-motion: reduce) {
  .dbr-recent-chevron,
  [data-dbr-ws-toggle="1"]::after,
  .dbr-switch,
  .dbr-switch::after {
    transition: none;
  }

  .dbr-recent-running {
    animation: none;
  }
}
`;
