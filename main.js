"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => StickyTopNotesPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/manager.ts
var import_obsidian2 = require("obsidian");

// src/stickyWidget.ts
var import_obsidian = require("obsidian");
var COLOR_LABELS = [
  { id: "yellow", label: "Yellow" },
  { id: "pink", label: "Pink" },
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "purple", label: "Purple" }
];
var FONT_PRESETS = [
  { size: 12, label: "Small (12px)" },
  { size: 14, label: "Medium (14px)" },
  { size: 17, label: "Large (17px)" },
  { size: 21, label: "Extra large (21px)" }
];
function applyGeometryProps(el, data) {
  el.setCssProps({
    "--st-x": `${Math.round(data.x)}px`,
    "--st-y": `${Math.round(data.y)}px`,
    "--st-w": `${Math.round(data.width)}px`,
    "--st-h": `${Math.round(data.height)}px`,
    "--st-z": String(data.zIndex),
    "--st-font-size": `${data.fontSize}px`
  });
}
function buildCollapsedPreview(text) {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return "Sticky note";
  }
  return trimmed.length > 26 ? `${trimmed.slice(0, 26)}\u2026` : trimmed;
}
function renderStickyWidget(layerEl, sticky, callbacks) {
  const root = layerEl.createDiv({
    cls: buildRootClasses(sticky)
  });
  root.setAttr("data-sticky-id", sticky.id);
  applyGeometryProps(root, sticky);
  root.addEventListener("pointerdown", () => {
    const nextZ = callbacks.onBringToFront();
    sticky.zIndex = nextZ;
    applyGeometryProps(root, sticky);
  });
  const topbar = root.createDiv({ cls: "st-topbar" });
  const dragArea = topbar.createDiv({ cls: "st-drag-area" });
  const statusTag = dragArea.createSpan({ cls: "st-topbar-tag" });
  const updateTopbarLabel = () => {
    if (sticky.collapsed) {
      statusTag.setText(buildCollapsedPreview(sticky.text));
      statusTag.removeClass("is-hidden");
    } else if (sticky.floating) {
      statusTag.setText("Float");
      statusTag.removeClass("is-hidden");
    } else {
      statusTag.setText("");
      statusTag.addClass("is-hidden");
    }
  };
  updateTopbarLabel();
  const actions = topbar.createDiv({ cls: "st-topbar-actions" });
  const menuBtn = actions.createEl("button", {
    cls: "clickable-icon st-topbar-btn",
    text: "\u22EF",
    type: "button"
  });
  menuBtn.setAttr("aria-label", "Sticky note options");
  const closeBtn = actions.createEl("button", {
    cls: "clickable-icon st-topbar-btn st-close-btn",
    text: "\xD7",
    type: "button"
  });
  closeBtn.setAttr("aria-label", "Delete sticky note");
  const body = root.createDiv({ cls: "st-body" });
  const spellEnabled = callbacks.spellcheck();
  const textarea = body.createEl("textarea", {
    cls: "st-textarea",
    placeholder: "Write a sticky note..."
  });
  textarea.value = sticky.text;
  textarea.spellcheck = spellEnabled;
  textarea.setAttr("spellcheck", spellEnabled ? "true" : "false");
  textarea.setAttr("aria-label", "Sticky note text");
  textarea.addEventListener("contextmenu", (ev) => {
    ev.stopPropagation();
  });
  const grip = root.createDiv({ cls: "st-resize-grip" });
  grip.setAttr("aria-label", "Resize sticky note");
  textarea.addEventListener("input", () => {
    sticky.text = textarea.value;
    callbacks.onUpdate({ text: textarea.value }, false);
    if (sticky.collapsed) {
      updateTopbarLabel();
    }
  });
  textarea.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.stopPropagation();
      textarea.blur();
    }
  });
  let pendingConfirm = false;
  let confirmTimer = null;
  closeBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (callbacks.confirmDelete() && sticky.text.trim().length > 0 && !pendingConfirm) {
      pendingConfirm = true;
      closeBtn.addClass("is-confirm");
      new import_obsidian.Notice("Click \xD7 again to delete this sticky note.");
      confirmTimer = window.setTimeout(() => {
        pendingConfirm = false;
        closeBtn.removeClass("is-confirm");
      }, 3e3);
      return;
    }
    if (confirmTimer !== null) {
      window.clearTimeout(confirmTimer);
    }
    callbacks.onDelete();
  });
  menuBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const menu = new import_obsidian.Menu();
    menu.addItem((item) => {
      item.setTitle("New sticky note").setIcon("plus").onClick(() => callbacks.onCreateNew());
    });
    menu.addItem((item) => {
      item.setTitle("Float on screen (stay visible while scrolling)").setIcon("pin").setChecked(sticky.floating).onClick(() => callbacks.onToggleFloat());
    });
    menu.addSeparator();
    for (const c of COLOR_LABELS) {
      menu.addItem((item) => {
        item.setTitle(`Color: ${c.label}`).setChecked(sticky.color === c.id).onClick(() => {
          sticky.color = c.id;
          root.setAttr("class", buildRootClasses(sticky));
          callbacks.onUpdate({ color: c.id }, true);
        });
      });
    }
    menu.addSeparator();
    for (const preset of FONT_PRESETS) {
      menu.addItem((item) => {
        item.setTitle(`Font size: ${preset.label}`).setChecked(sticky.fontSize === preset.size).onClick(() => {
          sticky.fontSize = preset.size;
          applyGeometryProps(root, sticky);
          callbacks.onUpdate({ fontSize: preset.size }, true);
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle(sticky.collapsed ? "Restore size" : "Minimize").setIcon(sticky.collapsed ? "maximize-2" : "minimize-2").onClick(() => {
        sticky.collapsed = !sticky.collapsed;
        root.setAttr("class", buildRootClasses(sticky));
        updateTopbarLabel();
        callbacks.onUpdate({ collapsed: sticky.collapsed }, true);
      });
    });
    menu.addItem((item) => {
      item.setTitle("Copy text").setIcon("copy").onClick(() => {
        void navigator.clipboard.writeText(sticky.text).then(() => new import_obsidian.Notice("Copied sticky note text.")).catch(() => new import_obsidian.Notice("Unable to copy to clipboard."));
      });
    });
    const mdView = callbacks.getMarkdownView();
    if (mdView) {
      menu.addItem((item) => {
        item.setTitle("Insert text into note").setIcon("file-input").onClick(() => {
          const content = sticky.text.trim();
          if (!content) {
            new import_obsidian.Notice("Sticky note is empty.");
            return;
          }
          const cursor = mdView.editor.getCursor();
          mdView.editor.replaceRange(`${content}
`, cursor);
          new import_obsidian.Notice("Inserted sticky text into note.");
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("Delete sticky note").setIcon("trash").onClick(() => callbacks.onDelete());
    });
    menu.showAtMouseEvent(ev);
  });
  dragArea.addEventListener("dblclick", (ev) => {
    ev.stopPropagation();
    sticky.collapsed = !sticky.collapsed;
    root.setAttr("class", buildRootClasses(sticky));
    updateTopbarLabel();
    callbacks.onUpdate({ collapsed: sticky.collapsed }, true);
  });
  let dragStartX = 0;
  let dragStartY = 0;
  let origX = sticky.x;
  let origY = sticky.y;
  let isDragging = false;
  topbar.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) {
      return;
    }
    const target = ev.target;
    if (target?.closest(".st-topbar-btn")) {
      return;
    }
    ev.preventDefault();
    isDragging = true;
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
    origX = sticky.x;
    origY = sticky.y;
    root.addClass("is-dragging");
    topbar.setPointerCapture(ev.pointerId);
  });
  topbar.addEventListener("pointermove", (ev) => {
    if (!isDragging) {
      return;
    }
    const bounds = callbacks.getBounds(sticky.floating);
    const maxX = Math.max(0, bounds.width - 70);
    const nextX = Math.max(0, Math.min(maxX, origX + (ev.clientX - dragStartX)));
    let nextY = Math.max(0, origY + (ev.clientY - dragStartY));
    if (sticky.floating) {
      const maxY = Math.max(0, bounds.height - 40);
      nextY = Math.min(maxY, nextY);
    }
    sticky.x = Math.round(nextX);
    sticky.y = Math.round(nextY);
    applyGeometryProps(root, sticky);
  });
  const endDrag = (ev) => {
    if (!isDragging) {
      return;
    }
    isDragging = false;
    root.removeClass("is-dragging");
    if (topbar.hasPointerCapture(ev.pointerId)) {
      topbar.releasePointerCapture(ev.pointerId);
    }
    callbacks.onUpdate({ x: sticky.x, y: sticky.y }, true);
  };
  topbar.addEventListener("pointerup", endDrag);
  topbar.addEventListener("pointercancel", endDrag);
  let resizeStartX = 0;
  let resizeStartY = 0;
  let origW = sticky.width;
  let origH = sticky.height;
  let isResizing = false;
  grip.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || sticky.collapsed) {
      return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    isResizing = true;
    resizeStartX = ev.clientX;
    resizeStartY = ev.clientY;
    origW = sticky.width;
    origH = sticky.height;
    root.addClass("is-resizing");
    grip.setPointerCapture(ev.pointerId);
  });
  grip.addEventListener("pointermove", (ev) => {
    if (!isResizing) {
      return;
    }
    const nextW = Math.max(160, Math.round(origW + (ev.clientX - resizeStartX)));
    const nextH = Math.max(120, Math.round(origH + (ev.clientY - resizeStartY)));
    sticky.width = nextW;
    sticky.height = nextH;
    applyGeometryProps(root, sticky);
  });
  const endResize = (ev) => {
    if (!isResizing) {
      return;
    }
    isResizing = false;
    root.removeClass("is-resizing");
    if (grip.hasPointerCapture(ev.pointerId)) {
      grip.releasePointerCapture(ev.pointerId);
    }
    callbacks.onUpdate({ width: sticky.width, height: sticky.height }, true);
  };
  grip.addEventListener("pointerup", endResize);
  grip.addEventListener("pointercancel", endResize);
  return {
    rootEl: root,
    focusEditor: () => {
      if (!sticky.collapsed) {
        textarea.focus();
      }
    }
  };
}
function buildRootClasses(sticky) {
  const classes = ["st-note", `st-color-${sticky.color}`];
  if (sticky.floating) {
    classes.push("is-floating");
  }
  if (sticky.collapsed) {
    classes.push("is-collapsed");
  }
  return classes.join(" ");
}

// src/manager.ts
var ANCHOR_LAYER_CLASS = "st-anchor-layer";
var FLOAT_LAYER_CLASS = "st-float-layer";
var ANCHOR_HOST_CLASS = "st-anchor-host";
var FLOAT_HOST_CLASS = "st-float-host";
var StickyLeafManager = class {
  app;
  store;
  constructor(app, store) {
    this.app = app;
    this.store = store;
  }
  getScrollContainer(view) {
    if (view instanceof import_obsidian2.MarkdownView) {
      if (view.getMode() === "source") {
        const cmScroller = view.contentEl.querySelector(".markdown-source-view .cm-scroller");
        if (cmScroller) {
          return cmScroller;
        }
      } else {
        const previewView = view.contentEl.querySelector(".markdown-preview-view");
        if (previewView) {
          return previewView;
        }
      }
    }
    const pdfContainer = view.contentEl.querySelector(".pdf-viewer-container");
    if (pdfContainer) {
      return pdfContainer;
    }
    return view.contentEl;
  }
  getFloatContainer(view) {
    return view.contentEl;
  }
  clearViewLayers(view) {
    const anchorLayers = view.contentEl.querySelectorAll(`.${ANCHOR_LAYER_CLASS}`);
    anchorLayers.forEach((el) => el.remove());
    const floatLayers = view.contentEl.querySelectorAll(`.${FLOAT_LAYER_CLASS}`);
    floatLayers.forEach((el) => el.remove());
    const anchorHosts = view.contentEl.querySelectorAll(`.${ANCHOR_HOST_CLASS}`);
    anchorHosts.forEach((el) => el.removeClass(ANCHOR_HOST_CLASS));
    view.contentEl.removeClass(ANCHOR_HOST_CLASS);
    view.contentEl.removeClass(FLOAT_HOST_CLASS);
  }
  syncAllLeaves(focusId) {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof import_obsidian2.FileView) {
        this.syncLeaf(leaf, focusId);
      }
    });
  }
  syncLeaf(leaf, focusId) {
    const view = leaf.view;
    if (!(view instanceof import_obsidian2.FileView)) {
      return;
    }
    this.clearViewLayers(view);
    const file = view.file;
    if (!file) {
      return;
    }
    const filePath = file.path;
    if (this.store.isHidden(filePath)) {
      return;
    }
    const stickies = this.store.getStickies(filePath);
    if (stickies.length === 0) {
      return;
    }
    const anchored = stickies.filter((s) => !s.floating);
    const floating = stickies.filter((s) => s.floating);
    let focusHandle = null;
    if (anchored.length > 0) {
      const scrollHost = this.getScrollContainer(view);
      scrollHost.addClass(ANCHOR_HOST_CLASS);
      const anchorLayer = scrollHost.createDiv({ cls: ANCHOR_LAYER_CLASS });
      anchorLayer.setAttr("data-file-path", filePath);
      for (const sticky of anchored) {
        const handle = this.mountSticky(anchorLayer, view, filePath, sticky);
        if (focusId && sticky.id === focusId) {
          focusHandle = handle;
        }
      }
    }
    if (floating.length > 0) {
      const floatHost = this.getFloatContainer(view);
      floatHost.addClass(FLOAT_HOST_CLASS);
      const floatLayer = floatHost.createDiv({ cls: FLOAT_LAYER_CLASS });
      floatLayer.setAttr("data-file-path", filePath);
      for (const sticky of floating) {
        const handle = this.mountSticky(floatLayer, view, filePath, sticky);
        if (focusId && sticky.id === focusId) {
          focusHandle = handle;
        }
      }
    }
    if (focusHandle) {
      window.requestAnimationFrame(() => focusHandle?.focusEditor());
    }
  }
  mountSticky(layerEl, view, filePath, sticky) {
    return renderStickyWidget(layerEl, sticky, {
      getBounds: (isFloating) => {
        const host = isFloating ? this.getFloatContainer(view) : this.getScrollContainer(view);
        return {
          width: Math.max(240, host.clientWidth),
          height: Math.max(200, host.clientHeight)
        };
      },
      confirmDelete: () => this.store.settings.confirmDelete,
      spellcheck: () => this.store.settings.spellcheck,
      onBringToFront: () => this.store.bringToFront(filePath, sticky.id),
      onUpdate: (patch, immediate) => {
        this.store.updateSticky(filePath, sticky.id, patch, immediate);
      },
      onToggleFloat: () => {
        void this.toggleFloatMode(view, filePath, sticky.id);
      },
      onCreateNew: () => {
        void this.createStickyInView(view);
      },
      onDelete: () => {
        void this.store.deleteSticky(filePath, sticky.id).then(() => {
          this.syncAllLeaves();
        });
      },
      getMarkdownView: () => view instanceof import_obsidian2.MarkdownView ? view : null
    });
  }
  async createStickyInActiveView() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian2.FileView);
    if (!view || !view.file) {
      new import_obsidian2.Notice("Open a note first to add a sticky note.");
      return;
    }
    await this.createStickyInView(view);
  }
  async createStickyInView(view) {
    const file = view.file;
    if (!file) {
      return;
    }
    const scrollHost = this.getScrollContainer(view);
    const existingCount = this.store.getStickies(file.path).length;
    const cascade = existingCount % 5 * 24;
    const defaultW = this.store.settings.defaultWidth;
    const spawnX = Math.max(24, scrollHost.clientWidth - defaultW - 36 - existingCount % 3 * 16);
    const spawnY = Math.max(24, scrollHost.scrollTop + 44 + cascade);
    const created = await this.store.createSticky(file.path, { x: spawnX, y: spawnY });
    this.syncAllLeaves(created.id);
  }
  async toggleFloatMode(view, filePath, stickyId) {
    const list = this.store.getStickies(filePath);
    const sticky = list.find((s) => s.id === stickyId);
    if (!sticky) {
      return;
    }
    const scrollHost = this.getScrollContainer(view);
    const scrollTop = scrollHost.scrollTop;
    const nextFloating = !sticky.floating;
    let nextY = sticky.y;
    if (nextFloating) {
      nextY = Math.max(16, Math.min(Math.max(16, view.contentEl.clientHeight - 60), sticky.y - scrollTop));
    } else {
      nextY = Math.max(0, sticky.y + scrollTop);
    }
    this.store.updateSticky(
      filePath,
      stickyId,
      { floating: nextFloating, y: Math.round(nextY) },
      true
    );
    this.syncAllLeaves();
  }
  async toggleHiddenInActiveView() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian2.FileView);
    if (!view || !view.file) {
      new import_obsidian2.Notice("Open a note first.");
      return;
    }
    const stickies = this.store.getStickies(view.file.path);
    if (stickies.length === 0) {
      new import_obsidian2.Notice("This note has no sticky notes.");
      return;
    }
    const hidden = await this.store.toggleHidden(view.file.path);
    this.syncAllLeaves();
    new import_obsidian2.Notice(hidden ? "Sticky notes hidden for this note." : "Sticky notes shown.");
  }
  async clearActiveView() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian2.FileView);
    if (!view || !view.file) {
      return;
    }
    const count = this.store.getStickies(view.file.path).length;
    if (count === 0) {
      new import_obsidian2.Notice("This note has no sticky notes.");
      return;
    }
    await this.store.clearNote(view.file.path);
    this.syncAllLeaves();
    new import_obsidian2.Notice(`Removed ${count} sticky note(s) from this note.`);
  }
  cleanupAll() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof import_obsidian2.FileView) {
        this.clearViewLayers(leaf.view);
      }
    });
  }
};

// src/settings.ts
var import_obsidian3 = require("obsidian");
var DEFAULT_SETTINGS = {
  defaultColor: "yellow",
  defaultFontSize: 14,
  defaultWidth: 240,
  defaultHeight: 200,
  confirmDelete: false,
  spellcheck: false
};
var StickyTopSettingTab = class extends import_obsidian3.PluginSettingTab {
  plugin;
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  getSettingDefinitions() {
    return [
      {
        name: "Default sticky color",
        desc: "Pastel color used for newly created sticky notes.",
        control: {
          type: "dropdown",
          key: "defaultColor",
          defaultValue: DEFAULT_SETTINGS.defaultColor,
          options: {
            yellow: "Yellow",
            pink: "Pink",
            blue: "Blue",
            green: "Green",
            purple: "Purple"
          }
        }
      },
      {
        name: "Default font size",
        desc: "Initial text size inside new sticky notes.",
        control: {
          type: "dropdown",
          key: "defaultFontSize",
          defaultValue: String(DEFAULT_SETTINGS.defaultFontSize),
          options: {
            "12": "Small (12px)",
            "14": "Medium (14px)",
            "17": "Large (17px)",
            "21": "Extra large (21px)"
          }
        }
      },
      {
        name: "Default width (px)",
        desc: "Width applied to new sticky notes.",
        control: {
          type: "slider",
          key: "defaultWidth",
          defaultValue: DEFAULT_SETTINGS.defaultWidth,
          min: 180,
          max: 440,
          step: 10
        }
      },
      {
        name: "Default height (px)",
        desc: "Height applied to new sticky notes.",
        control: {
          type: "slider",
          key: "defaultHeight",
          defaultValue: DEFAULT_SETTINGS.defaultHeight,
          min: 140,
          max: 420,
          step: 10
        }
      },
      {
        name: "Only delete via menu or confirmation",
        desc: "Require clicking a second time on \xD7 to delete non-empty sticky notes.",
        control: {
          type: "toggle",
          key: "confirmDelete",
          defaultValue: DEFAULT_SETTINGS.confirmDelete
        }
      },
      {
        name: "Spellcheck in sticky notes",
        desc: "Show spellcheck underlines inside sticky notes (right-click a word to view suggestions).",
        control: {
          type: "toggle",
          key: "spellcheck",
          defaultValue: DEFAULT_SETTINGS.spellcheck
        }
      }
    ];
  }
  getControlValue(key) {
    const settings = this.plugin.store.settings;
    switch (key) {
      case "defaultColor":
        return settings.defaultColor;
      case "defaultFontSize":
        return String(settings.defaultFontSize);
      case "defaultWidth":
        return settings.defaultWidth;
      case "defaultHeight":
        return settings.defaultHeight;
      case "confirmDelete":
        return settings.confirmDelete;
      case "spellcheck":
        return settings.spellcheck;
      default:
        return void 0;
    }
  }
  async setControlValue(key, value) {
    switch (key) {
      case "defaultColor":
        await this.plugin.store.updateSettings({ defaultColor: value });
        break;
      case "defaultFontSize":
        await this.plugin.store.updateSettings({
          defaultFontSize: Number.parseInt(String(value), 10) || 14
        });
        break;
      case "defaultWidth":
        if (typeof value === "number") {
          await this.plugin.store.updateSettings({ defaultWidth: value });
        }
        break;
      case "defaultHeight":
        if (typeof value === "number") {
          await this.plugin.store.updateSettings({ defaultHeight: value });
        }
        break;
      case "confirmDelete":
        await this.plugin.store.updateSettings({ confirmDelete: Boolean(value) });
        break;
      case "spellcheck":
        await this.plugin.store.updateSettings({ spellcheck: Boolean(value) });
        this.plugin.refresh();
        break;
    }
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    const settings = this.plugin.store.settings;
    new import_obsidian3.Setting(containerEl).setName("Default sticky color").setDesc("Pastel color used for newly created sticky notes.").addDropdown((drop) => {
      drop.addOption("yellow", "Yellow").addOption("pink", "Pink").addOption("blue", "Blue").addOption("green", "Green").addOption("purple", "Purple").setValue(settings.defaultColor).onChange(async (value) => {
        await this.plugin.store.updateSettings({ defaultColor: value });
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Default font size").setDesc("Initial text size inside new sticky notes.").addDropdown((drop) => {
      drop.addOption("12", "Small (12px)").addOption("14", "Medium (14px)").addOption("17", "Large (17px)").addOption("21", "Extra large (21px)").setValue(String(settings.defaultFontSize)).onChange(async (value) => {
        await this.plugin.store.updateSettings({
          defaultFontSize: Number.parseInt(value, 10) || 14
        });
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Default width (px)").setDesc("Width applied to new sticky notes.").addSlider((slider) => {
      slider.setLimits(180, 440, 10).setValue(settings.defaultWidth).setDynamicTooltip();
      slider.sliderEl.addEventListener("input", () => {
        void this.plugin.store.updateSettings({ defaultWidth: slider.getValue() });
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Default height (px)").setDesc("Height applied to new sticky notes.").addSlider((slider) => {
      slider.setLimits(140, 420, 10).setValue(settings.defaultHeight).setDynamicTooltip();
      slider.sliderEl.addEventListener("input", () => {
        void this.plugin.store.updateSettings({ defaultHeight: slider.getValue() });
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Only delete via menu or confirmation").setDesc("Require clicking a second time on \xD7 to delete non-empty sticky notes.").addToggle((toggle) => {
      toggle.setValue(settings.confirmDelete).onChange(async (value) => {
        await this.plugin.store.updateSettings({ confirmDelete: value });
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Spellcheck in sticky notes").setDesc("Show spellcheck underlines inside sticky notes (right-click a word to view suggestions).").addToggle((toggle) => {
      toggle.setValue(settings.spellcheck).onChange(async (value) => {
        await this.plugin.store.updateSettings({ spellcheck: value });
        this.plugin.refresh();
      });
    });
  }
};

// src/store.ts
function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
function isRecord(val) {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}
var StickyStore = class {
  plugin;
  data = {
    settings: { ...DEFAULT_SETTINGS },
    notes: {},
    hiddenNotes: {}
  };
  saveTimer = null;
  constructor(plugin) {
    this.plugin = plugin;
  }
  get settings() {
    return this.data.settings;
  }
  async load() {
    const raw = await this.plugin.loadData();
    if (!isRecord(raw)) {
      return;
    }
    const rawSettings = isRecord(raw.settings) ? raw.settings : {};
    this.data.settings = {
      ...DEFAULT_SETTINGS,
      ...rawSettings
    };
    if (isRecord(raw.notes)) {
      const cleanNotes = {};
      for (const [path, list] of Object.entries(raw.notes)) {
        if (Array.isArray(list) && list.length > 0) {
          cleanNotes[path] = list.map((item) => this.normalizeSticky(item));
        }
      }
      this.data.notes = cleanNotes;
    }
    if (isRecord(raw.hiddenNotes)) {
      const cleanHidden = {};
      for (const [path, hidden] of Object.entries(raw.hiddenNotes)) {
        if (hidden === true) {
          cleanHidden[path] = true;
        }
      }
      this.data.hiddenNotes = cleanHidden;
    }
  }
  normalizeSticky(raw) {
    const item = isRecord(raw) ? raw : {};
    const validColors = /* @__PURE__ */ new Set(["yellow", "pink", "blue", "green", "purple"]);
    const rawColor = typeof item.color === "string" && validColors.has(item.color) ? item.color : this.data.settings.defaultColor;
    return {
      id: typeof item.id === "string" && item.id ? item.id : generateId(),
      text: typeof item.text === "string" ? item.text : "",
      color: rawColor,
      fontSize: typeof item.fontSize === "number" && Number.isFinite(item.fontSize) ? Math.max(9, Math.min(32, item.fontSize)) : this.data.settings.defaultFontSize,
      x: typeof item.x === "number" && Number.isFinite(item.x) ? Math.max(0, item.x) : 40,
      y: typeof item.y === "number" && Number.isFinite(item.y) ? Math.max(0, item.y) : 40,
      width: typeof item.width === "number" && Number.isFinite(item.width) ? Math.max(160, item.width) : this.data.settings.defaultWidth,
      height: typeof item.height === "number" && Number.isFinite(item.height) ? Math.max(120, item.height) : this.data.settings.defaultHeight,
      zIndex: typeof item.zIndex === "number" && Number.isFinite(item.zIndex) ? item.zIndex : 1,
      floating: item.floating === true,
      collapsed: item.collapsed === true,
      updatedAt: typeof item.updatedAt === "number" && Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now()
    };
  }
  async flushSave() {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.plugin.saveData(this.data);
  }
  scheduleSave() {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.plugin.saveData(this.data);
    }, 250);
  }
  async updateSettings(patch) {
    this.data.settings = {
      ...this.data.settings,
      ...patch
    };
    await this.flushSave();
  }
  getStickies(filePath) {
    return this.data.notes[filePath] ?? [];
  }
  isHidden(filePath) {
    return this.data.hiddenNotes[filePath] === true;
  }
  async toggleHidden(filePath) {
    if (this.data.hiddenNotes[filePath]) {
      delete this.data.hiddenNotes[filePath];
      await this.flushSave();
      return false;
    }
    this.data.hiddenNotes[filePath] = true;
    await this.flushSave();
    return true;
  }
  nextZIndex(filePath) {
    const existing = this.getStickies(filePath);
    let maxZ = 0;
    for (const s of existing) {
      if (s.zIndex > maxZ) {
        maxZ = s.zIndex;
      }
    }
    return maxZ + 1;
  }
  async createSticky(filePath, pos) {
    delete this.data.hiddenNotes[filePath];
    const list = this.data.notes[filePath] ?? [];
    const sticky = {
      id: generateId(),
      text: "",
      color: this.data.settings.defaultColor,
      fontSize: this.data.settings.defaultFontSize,
      x: Math.max(0, Math.round(pos.x)),
      y: Math.max(0, Math.round(pos.y)),
      width: this.data.settings.defaultWidth,
      height: this.data.settings.defaultHeight,
      zIndex: this.nextZIndex(filePath),
      floating: false,
      collapsed: false,
      updatedAt: Date.now()
    };
    list.push(sticky);
    this.data.notes[filePath] = list;
    await this.flushSave();
    return sticky;
  }
  updateSticky(filePath, id, patch, immediate = false) {
    const list = this.data.notes[filePath];
    if (!list) {
      return null;
    }
    const target = list.find((item) => item.id === id);
    if (!target) {
      return null;
    }
    Object.assign(target, patch, { updatedAt: Date.now() });
    if (immediate) {
      void this.flushSave();
    } else {
      this.scheduleSave();
    }
    return target;
  }
  bringToFront(filePath, id) {
    const list = this.data.notes[filePath];
    if (!list) {
      return 1;
    }
    const target = list.find((item) => item.id === id);
    if (!target) {
      return 1;
    }
    const nextZ = this.nextZIndex(filePath);
    if (target.zIndex < nextZ - 1 || nextZ === 1) {
      target.zIndex = nextZ;
      this.scheduleSave();
    }
    return target.zIndex;
  }
  async deleteSticky(filePath, id) {
    const list = this.data.notes[filePath];
    if (!list) {
      return;
    }
    const remaining = list.filter((item) => item.id !== id);
    if (remaining.length === 0) {
      delete this.data.notes[filePath];
      delete this.data.hiddenNotes[filePath];
    } else {
      this.data.notes[filePath] = remaining;
    }
    await this.flushSave();
  }
  async clearNote(filePath) {
    delete this.data.notes[filePath];
    delete this.data.hiddenNotes[filePath];
    await this.flushSave();
  }
  async handleRename(oldPath, newPath) {
    let changed = false;
    if (this.data.notes[oldPath]) {
      this.data.notes[newPath] = this.data.notes[oldPath];
      delete this.data.notes[oldPath];
      changed = true;
    }
    if (this.data.hiddenNotes[oldPath]) {
      this.data.hiddenNotes[newPath] = true;
      delete this.data.hiddenNotes[oldPath];
      changed = true;
    }
    if (changed) {
      await this.flushSave();
    }
    return changed;
  }
  async handleDelete(filePath) {
    let changed = false;
    if (this.data.notes[filePath]) {
      delete this.data.notes[filePath];
      changed = true;
    }
    if (this.data.hiddenNotes[filePath]) {
      delete this.data.hiddenNotes[filePath];
      changed = true;
    }
    if (changed) {
      await this.flushSave();
    }
    return changed;
  }
};

// src/main.ts
var StickyTopNotesPlugin = class extends import_obsidian4.Plugin {
  store;
  manager;
  async onload() {
    this.store = new StickyStore(this);
    await this.store.load();
    this.manager = new StickyLeafManager(this.app, this.store);
    this.addRibbonIcon("sticky-note", "Add sticky note to current note", () => {
      void this.manager.createStickyInActiveView();
    });
    this.addCommand({
      id: "add-sticky-note",
      name: "Add sticky note to current note",
      callback: () => {
        void this.manager.createStickyInActiveView();
      }
    });
    this.addCommand({
      id: "toggle-note-stickies",
      name: "Toggle sticky notes visibility in current note",
      callback: () => {
        void this.manager.toggleHiddenInActiveView();
      }
    });
    this.addCommand({
      id: "clear-note-stickies",
      name: "Delete all sticky notes in current note",
      callback: () => {
        void this.manager.clearActiveView();
      }
    });
    this.addSettingTab(new StickyTopSettingTab(this.app, this));
    this.registerEvent(
      this.app.workspace.on("file-open", () => {
        window.requestAnimationFrame(() => this.manager.syncAllLeaves());
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        if (leaf) {
          window.requestAnimationFrame(() => this.manager.syncLeaf(leaf));
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        window.requestAnimationFrame(() => this.manager.syncAllLeaves());
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (file instanceof import_obsidian4.TFile) {
          void this.store.handleRename(oldPath, file.path).then((changed) => {
            if (changed) {
              this.manager.syncAllLeaves();
            }
          });
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof import_obsidian4.TFile) {
          void this.store.handleDelete(file.path).then((changed) => {
            if (changed) {
              this.manager.syncAllLeaves();
            }
          });
        }
      })
    );
    this.app.workspace.onLayoutReady(() => {
      this.manager.syncAllLeaves();
    });
  }
  refresh() {
    this.manager.syncAllLeaves();
  }
  onunload() {
    void this.store.flushSave();
    this.manager.cleanupAll();
  }
};
