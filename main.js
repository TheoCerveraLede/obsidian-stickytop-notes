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
var import_obsidian5 = require("obsidian");

// src/manager.ts
var import_obsidian3 = require("obsidian");

// src/colorPickerModal.ts
var import_obsidian = require("obsidian");

// src/colorUtils.ts
var PRESET_COLORS = [
  "yellow",
  "pink",
  "blue",
  "green",
  "purple"
];
var PRESET_HEX_MAP = {
  yellow: "#fff3a3",
  pink: "#ffd1dc",
  blue: "#cfe8ff",
  green: "#d4f5c7",
  purple: "#e5d4ff"
};
var DEFAULT_CUSTOM_HEX = "#ffe4b5";
var PRESET_COLOR_SET = new Set(PRESET_COLORS);
var CUSTOM_COLOR_CSS_KEYS = [
  "--st-bg",
  "--st-border",
  "--st-topbar-bg",
  "--st-ink",
  "--st-ink-muted",
  "--st-placeholder",
  "--st-selection-bg",
  "--st-selection-ink",
  "--st-tag-bg",
  "--st-btn-hover",
  "--st-grip",
  "--st-close-hover-bg",
  "--st-close-hover-ink"
];
function isPresetColor(value) {
  return typeof value === "string" && PRESET_COLOR_SET.has(value);
}
function normalizeHexColor(value) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim().toLowerCase();
  const raw = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-f]{3}$/.test(raw)) {
    const expanded = raw.split("").map((ch) => `${ch}${ch}`).join("");
    return `#${expanded}`;
  }
  if (/^[0-9a-f]{6}$/.test(raw)) {
    return `#${raw}`;
  }
  return null;
}
function hexToRgb(hex) {
  const normalized = normalizeHexColor(hex) ?? DEFAULT_CUSTOM_HEX;
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
  return { r, g, b };
}
function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}
function rgbToHex(r, g, b) {
  const toHex = (value) => clampByte(value).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
function parseColorInput(input) {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  const hex = normalizeHexColor(trimmed);
  if (hex) {
    return hex;
  }
  const rgbFuncMatch = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(trimmed);
  const rgbCommaMatch = /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/.exec(trimmed);
  const rgbSpaceMatch = /^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})$/.exec(trimmed);
  const match = rgbFuncMatch ?? rgbCommaMatch ?? rgbSpaceMatch;
  if (!match) {
    return null;
  }
  const r = Number.parseInt(match[1], 10);
  const g = Number.parseInt(match[2], 10);
  const b = Number.parseInt(match[3], 10);
  if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
    return null;
  }
  return rgbToHex(r, g, b);
}
function srgbToLinear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}
function isDarkColor(hex) {
  return getRelativeLuminance(hex) < 0.36;
}
function mixHex(hexA, hexB, weightB) {
  const t = Math.max(0, Math.min(1, weightB));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}
function buildCustomColorCssProps(hex) {
  const bg = normalizeHexColor(hex) ?? DEFAULT_CUSTOM_HEX;
  const dark = isDarkColor(bg);
  if (dark) {
    return {
      "--st-bg": bg,
      "--st-border": mixHex(bg, "#ffffff", 0.2),
      "--st-topbar-bg": "rgba(255, 255, 255, 0.08)",
      "--st-ink": "#f5f7fa",
      "--st-ink-muted": "rgba(245, 247, 250, 0.72)",
      "--st-placeholder": "rgba(245, 247, 250, 0.5)",
      "--st-selection-bg": "rgba(255, 255, 255, 0.24)",
      "--st-selection-ink": "#ffffff",
      "--st-tag-bg": "rgba(255, 255, 255, 0.14)",
      "--st-btn-hover": "rgba(255, 255, 255, 0.14)",
      "--st-grip": "rgba(245, 247, 250, 0.5)",
      "--st-close-hover-bg": "rgba(248, 113, 113, 0.28)",
      "--st-close-hover-ink": "#fecaca"
    };
  }
  return {
    "--st-bg": bg,
    "--st-border": mixHex(bg, "#000000", 0.22),
    "--st-topbar-bg": "rgba(0, 0, 0, 0.055)",
    "--st-ink": "#1f2328",
    "--st-ink-muted": "rgba(31, 35, 40, 0.62)",
    "--st-placeholder": "rgba(31, 35, 40, 0.42)",
    "--st-selection-bg": "rgba(31, 35, 40, 0.18)",
    "--st-selection-ink": "#1f2328",
    "--st-tag-bg": "rgba(0, 0, 0, 0.07)",
    "--st-btn-hover": "rgba(0, 0, 0, 0.08)",
    "--st-grip": "rgba(31, 35, 40, 0.45)",
    "--st-close-hover-bg": "rgba(220, 38, 38, 0.13)",
    "--st-close-hover-ink": "#b91c1c"
  };
}
function buildClearCustomColorCssProps() {
  const props = {};
  for (const key of CUSTOM_COLOR_CSS_KEYS) {
    props[key] = "";
  }
  return props;
}
function resolveInitialCustomHex(stickyColor, stickyCustomColor, defaultCustomColor) {
  const normalizedCustom = normalizeHexColor(stickyCustomColor);
  if (normalizedCustom) {
    return normalizedCustom;
  }
  if (isPresetColor(stickyColor)) {
    return PRESET_HEX_MAP[stickyColor];
  }
  return normalizeHexColor(defaultCustomColor) ?? DEFAULT_CUSTOM_HEX;
}
function updateRecentCustomColors(existing, hex, max = 6) {
  const normalized = normalizeHexColor(hex);
  const result = [];
  if (normalized) {
    result.push(normalized);
  }
  for (const item of existing) {
    const candidate = normalizeHexColor(item);
    if (candidate && !result.includes(candidate)) {
      result.push(candidate);
    }
    if (result.length >= max) {
      break;
    }
  }
  return result.slice(0, max);
}

// src/colorPickerModal.ts
var PRESET_NAMES = {
  yellow: "Yellow",
  pink: "Pink",
  blue: "Blue",
  green: "Green",
  purple: "Purple"
};
var StickyColorPickerModal = class extends import_obsidian.Modal {
  currentHex;
  recentColors;
  onApply;
  isValid = true;
  constructor(app, initialColor, recentColors, onApply) {
    super(app);
    this.currentHex = normalizeHexColor(initialColor) ?? "#ffe4b5";
    this.recentColors = recentColors;
    this.onApply = onApply;
  }
  onOpen() {
    const { contentEl, modalEl, titleEl } = this;
    contentEl.empty();
    modalEl.addClass("st-color-modal");
    titleEl.setText("Custom sticky color");
    const previewEl = contentEl.createDiv({ cls: "st-color-preview" });
    const previewTopbar = previewEl.createDiv({ cls: "st-color-preview-topbar" });
    previewTopbar.createSpan({ cls: "st-color-preview-tag", text: "Preview" });
    const previewActions = previewTopbar.createDiv({ cls: "st-color-preview-actions" });
    previewActions.createSpan({ text: "\u22EF" });
    previewActions.createSpan({ text: "\xD7" });
    previewEl.createDiv({
      cls: "st-color-preview-body",
      text: "Sample sticky note text with automatic contrast."
    });
    const pickerRow = contentEl.createDiv({ cls: "st-color-picker-row" });
    const nativeInput = pickerRow.createEl("input", {
      cls: "st-color-native",
      type: "color"
    });
    nativeInput.setAttr("aria-label", "Color palette");
    nativeInput.value = this.currentHex;
    const hexWrap = pickerRow.createDiv({ cls: "st-color-hex-wrap" });
    hexWrap.createSpan({ cls: "st-color-field-label", text: "HEX (or rgb)" });
    const hexInput = hexWrap.createEl("input", {
      cls: "st-color-hex-input",
      type: "text",
      placeholder: "#ffe4b5 or rgb(255, 228, 181)"
    });
    hexInput.value = this.currentHex;
    const errorEl = contentEl.createDiv({ cls: "st-color-error is-hidden" });
    const rgbRow = contentEl.createDiv({ cls: "st-color-rgb-row" });
    const rgbInputs = {
      r: this.createRgbField(rgbRow, "R"),
      g: this.createRgbField(rgbRow, "G"),
      b: this.createRgbField(rgbRow, "B")
    };
    const applyBtnRef = { el: null };
    const setValidityError = (message) => {
      if (message) {
        this.isValid = false;
        hexInput.addClass("is-invalid");
        errorEl.setText(message);
        errorEl.removeClass("is-hidden");
        if (applyBtnRef.el) {
          applyBtnRef.el.disabled = true;
        }
      } else {
        this.isValid = true;
        hexInput.removeClass("is-invalid");
        errorEl.setText("");
        errorEl.addClass("is-hidden");
        if (applyBtnRef.el) {
          applyBtnRef.el.disabled = false;
        }
      }
    };
    const syncUi = (hex, source) => {
      this.currentHex = hex;
      previewEl.setCssProps(buildCustomColorCssProps(hex));
      if (source !== "native") {
        nativeInput.value = hex;
      }
      if (source !== "hex") {
        hexInput.value = hex;
      }
      if (source !== "rgb") {
        const rgb = hexToRgb(hex);
        rgbInputs.r.value = String(rgb.r);
        rgbInputs.g.value = String(rgb.g);
        rgbInputs.b.value = String(rgb.b);
      }
      setValidityError(null);
    };
    const submit = () => {
      if (!this.isValid) {
        return;
      }
      this.onApply(this.currentHex);
      this.close();
    };
    nativeInput.addEventListener("input", () => {
      const parsed = normalizeHexColor(nativeInput.value);
      if (parsed) {
        syncUi(parsed, "native");
      }
    });
    hexInput.addEventListener("input", () => {
      const parsed = parseColorInput(hexInput.value);
      if (parsed) {
        syncUi(parsed, "hex");
      } else {
        setValidityError("Enter a valid HEX (#ffe4b5) or RGB (rgb(255, 228, 181)).");
      }
    });
    hexInput.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && this.isValid) {
        ev.preventDefault();
        submit();
      }
    });
    const handleRgbInput = () => {
      const r = Number.parseInt(rgbInputs.r.value, 10);
      const g = Number.parseInt(rgbInputs.g.value, 10);
      const b = Number.parseInt(rgbInputs.b.value, 10);
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
        setValidityError("RGB channels must be integers between 0 and 255.");
        return;
      }
      syncUi(rgbToHex(r, g, b), "rgb");
    };
    for (const key of ["r", "g", "b"]) {
      rgbInputs[key].addEventListener("input", handleRgbInput);
      rgbInputs[key].addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && this.isValid) {
          ev.preventDefault();
          submit();
        }
      });
    }
    const swatchesGroup = contentEl.createDiv({ cls: "st-color-swatches-group" });
    swatchesGroup.createDiv({ cls: "st-color-field-label", text: "Presets" });
    const presetRow = swatchesGroup.createDiv({ cls: "st-color-swatches" });
    for (const preset of PRESET_COLORS) {
      const hex = PRESET_HEX_MAP[preset];
      const btn = presetRow.createEl("button", {
        cls: "st-color-swatch",
        type: "button"
      });
      btn.setCssProps({ "--st-swatch": hex });
      btn.setAttr("aria-label", `${PRESET_NAMES[preset]} (${hex})`);
      btn.setAttr("title", `${PRESET_NAMES[preset]} (${hex})`);
      btn.addEventListener("click", () => syncUi(hex, "swatch"));
    }
    if (this.recentColors.length > 0) {
      swatchesGroup.createDiv({ cls: "st-color-field-label", text: "Recent" });
      const recentRow = swatchesGroup.createDiv({ cls: "st-color-swatches" });
      for (const hex of this.recentColors) {
        const btn = recentRow.createEl("button", {
          cls: "st-color-swatch",
          type: "button"
        });
        btn.setCssProps({ "--st-swatch": hex });
        btn.setAttr("aria-label", `Recent color ${hex}`);
        btn.setAttr("title", hex);
        btn.addEventListener("click", () => syncUi(hex, "swatch"));
      }
    }
    const footer = contentEl.createDiv({ cls: "st-color-modal-footer" });
    const cancelBtn = footer.createEl("button", {
      text: "Cancel",
      type: "button"
    });
    cancelBtn.addEventListener("click", () => this.close());
    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "Apply color",
      type: "button"
    });
    applyBtn.addEventListener("click", submit);
    applyBtnRef.el = applyBtn;
    syncUi(this.currentHex, "init");
  }
  createRgbField(parent, label) {
    const field = parent.createDiv({ cls: "st-color-rgb-field" });
    field.createSpan({ cls: "st-color-field-label", text: label });
    const input = field.createEl("input", {
      cls: "st-color-rgb-input",
      type: "number"
    });
    input.setAttr("min", "0");
    input.setAttr("max", "255");
    input.setAttr("step", "1");
    input.setAttr("aria-label", `${label} channel (0-255)`);
    return input;
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/stickyWidget.ts
var import_obsidian2 = require("obsidian");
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
function applyColorProps(el, data, defaultCustomColor) {
  if (data.color === "custom") {
    const hex = resolveInitialCustomHex(data.color, data.customColor, defaultCustomColor);
    el.setCssProps(buildCustomColorCssProps(hex));
  } else {
    el.setCssProps(buildClearCustomColorCssProps());
  }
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
  applyColorProps(root, sticky, callbacks.getDefaultCustomColor());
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
      new import_obsidian2.Notice("Click \xD7 again to delete this sticky note.");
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
    const menu = new import_obsidian2.Menu();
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
          applyColorProps(root, sticky, callbacks.getDefaultCustomColor());
          callbacks.onUpdate({ color: c.id }, true);
        });
      });
    }
    menu.addItem((item) => {
      const isCustom = sticky.color === "custom";
      const customLabel = isCustom && sticky.customColor ? `Color: Custom (${sticky.customColor.toUpperCase()})\u2026` : "Color: Custom\u2026";
      item.setTitle(customLabel).setIcon("palette").setChecked(isCustom).onClick(() => {
        const initialHex = resolveInitialCustomHex(
          sticky.color,
          sticky.customColor,
          callbacks.getDefaultCustomColor()
        );
        callbacks.openCustomColorPicker(initialHex, (pickedHex) => {
          sticky.color = "custom";
          sticky.customColor = pickedHex;
          root.setAttr("class", buildRootClasses(sticky));
          applyColorProps(root, sticky, callbacks.getDefaultCustomColor());
          callbacks.onUpdate({ color: "custom", customColor: pickedHex }, true);
        });
      });
    });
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
        void navigator.clipboard.writeText(sticky.text).then(() => new import_obsidian2.Notice("Copied sticky note text.")).catch(() => new import_obsidian2.Notice("Unable to copy to clipboard."));
      });
    });
    const mdView = callbacks.getMarkdownView();
    if (mdView) {
      menu.addItem((item) => {
        item.setTitle("Insert text into note").setIcon("file-input").onClick(() => {
          const content = sticky.text.trim();
          if (!content) {
            new import_obsidian2.Notice("Sticky note is empty.");
            return;
          }
          const cursor = mdView.editor.getCursor();
          mdView.editor.replaceRange(`${content}
`, cursor);
          new import_obsidian2.Notice("Inserted sticky text into note.");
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
    if (view instanceof import_obsidian3.MarkdownView) {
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
      if (leaf.view instanceof import_obsidian3.FileView) {
        this.syncLeaf(leaf, focusId);
      }
    });
  }
  syncLeaf(leaf, focusId) {
    const view = leaf.view;
    if (!(view instanceof import_obsidian3.FileView)) {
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
      getDefaultCustomColor: () => this.store.settings.defaultCustomColor,
      openCustomColorPicker: (currentHex, onPick) => {
        new StickyColorPickerModal(
          this.app,
          currentHex,
          this.store.settings.recentCustomColors,
          (pickedHex) => {
            this.store.recordRecentCustomColor(pickedHex);
            onPick(pickedHex);
          }
        ).open();
      },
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
      getMarkdownView: () => view instanceof import_obsidian3.MarkdownView ? view : null
    });
  }
  async createStickyInActiveView() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian3.FileView);
    if (!view || !view.file) {
      new import_obsidian3.Notice("Open a note first to add a sticky note.");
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
    const view = this.app.workspace.getActiveViewOfType(import_obsidian3.FileView);
    if (!view || !view.file) {
      new import_obsidian3.Notice("Open a note first.");
      return;
    }
    const stickies = this.store.getStickies(view.file.path);
    if (stickies.length === 0) {
      new import_obsidian3.Notice("This note has no sticky notes.");
      return;
    }
    const hidden = await this.store.toggleHidden(view.file.path);
    this.syncAllLeaves();
    new import_obsidian3.Notice(hidden ? "Sticky notes hidden for this note." : "Sticky notes shown.");
  }
  async clearActiveView() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian3.FileView);
    if (!view || !view.file) {
      return;
    }
    const count = this.store.getStickies(view.file.path).length;
    if (count === 0) {
      new import_obsidian3.Notice("This note has no sticky notes.");
      return;
    }
    await this.store.clearNote(view.file.path);
    this.syncAllLeaves();
    new import_obsidian3.Notice(`Removed ${count} sticky note(s) from this note.`);
  }
  cleanupAll() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof import_obsidian3.FileView) {
        this.clearViewLayers(leaf.view);
      }
    });
  }
};

// src/settings.ts
var import_obsidian4 = require("obsidian");
var DEFAULT_SETTINGS = {
  defaultColor: "yellow",
  defaultCustomColor: DEFAULT_CUSTOM_HEX,
  recentCustomColors: [],
  defaultFontSize: 14,
  defaultWidth: 240,
  defaultHeight: 200,
  confirmDelete: false,
  spellcheck: false
};
var StickyTopSettingTab = class extends import_obsidian4.PluginSettingTab {
  plugin;
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  getSettingDefinitions() {
    return [
      {
        name: "Default sticky color",
        desc: "Color used for newly created sticky notes.",
        control: {
          type: "dropdown",
          key: "defaultColor",
          defaultValue: DEFAULT_SETTINGS.defaultColor,
          options: {
            yellow: "Yellow",
            pink: "Pink",
            blue: "Blue",
            green: "Green",
            purple: "Purple",
            custom: "Custom color"
          }
        }
      },
      {
        name: "Default custom color",
        desc: "Hex or RGB color used when Default sticky color is set to Custom color.",
        control: {
          type: "color",
          key: "defaultCustomColor",
          defaultValue: DEFAULT_SETTINGS.defaultCustomColor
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
      case "defaultCustomColor":
        return settings.defaultCustomColor;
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
        if (isPresetColor(value) || value === "custom") {
          await this.plugin.store.updateSettings({ defaultColor: value });
        }
        break;
      case "defaultCustomColor":
        if (typeof value === "string") {
          const parsed = parseColorInput(value);
          if (parsed) {
            await this.plugin.store.updateSettings({ defaultCustomColor: parsed });
          }
        }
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
    new import_obsidian4.Setting(containerEl).setName("Default sticky color").setDesc("Color used for newly created sticky notes.").addDropdown((drop) => {
      drop.addOption("yellow", "Yellow").addOption("pink", "Pink").addOption("blue", "Blue").addOption("green", "Green").addOption("purple", "Purple").addOption("custom", "Custom color").setValue(settings.defaultColor).onChange(async (value) => {
        if (isPresetColor(value) || value === "custom") {
          await this.plugin.store.updateSettings({ defaultColor: value });
        }
      });
    });
    let colorPickerRef = null;
    let hexTextRef = null;
    let syncingCustomColor = false;
    new import_obsidian4.Setting(containerEl).setName("Default custom color").setDesc("Pick from the palette or enter a HEX / RGB color (#ffe4b5 or rgb(255, 228, 181)).").addColorPicker((picker) => {
      colorPickerRef = picker;
      picker.setValue(settings.defaultCustomColor).onChange(async (value) => {
        if (syncingCustomColor) {
          return;
        }
        const parsed = parseColorInput(value);
        if (!parsed) {
          return;
        }
        syncingCustomColor = true;
        hexTextRef?.setValue(parsed);
        hexTextRef?.inputEl.removeClass("is-invalid");
        syncingCustomColor = false;
        await this.plugin.store.updateSettings({ defaultCustomColor: parsed });
      });
    }).addText((text) => {
      hexTextRef = text;
      text.setPlaceholder("#ffe4b5 or rgb(255, 228, 181)").setValue(settings.defaultCustomColor).onChange(async (value) => {
        if (syncingCustomColor) {
          return;
        }
        const parsed = parseColorInput(value);
        if (!parsed) {
          text.inputEl.addClass("is-invalid");
          return;
        }
        text.inputEl.removeClass("is-invalid");
        syncingCustomColor = true;
        colorPickerRef?.setValue(parsed);
        syncingCustomColor = false;
        await this.plugin.store.updateSettings({ defaultCustomColor: parsed });
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Default font size").setDesc("Initial text size inside new sticky notes.").addDropdown((drop) => {
      drop.addOption("12", "Small (12px)").addOption("14", "Medium (14px)").addOption("17", "Large (17px)").addOption("21", "Extra large (21px)").setValue(String(settings.defaultFontSize)).onChange(async (value) => {
        await this.plugin.store.updateSettings({
          defaultFontSize: Number.parseInt(value, 10) || 14
        });
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Default width (px)").setDesc("Width applied to new sticky notes.").addSlider((slider) => {
      slider.setLimits(180, 440, 10).setValue(settings.defaultWidth).setDynamicTooltip();
      slider.sliderEl.addEventListener("input", () => {
        void this.plugin.store.updateSettings({ defaultWidth: slider.getValue() });
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Default height (px)").setDesc("Height applied to new sticky notes.").addSlider((slider) => {
      slider.setLimits(140, 420, 10).setValue(settings.defaultHeight).setDynamicTooltip();
      slider.sliderEl.addEventListener("input", () => {
        void this.plugin.store.updateSettings({ defaultHeight: slider.getValue() });
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Only delete via menu or confirmation").setDesc("Require clicking a second time on \xD7 to delete non-empty sticky notes.").addToggle((toggle) => {
      toggle.setValue(settings.confirmDelete).onChange(async (value) => {
        await this.plugin.store.updateSettings({ confirmDelete: value });
      });
    });
    new import_obsidian4.Setting(containerEl).setName("Spellcheck in sticky notes").setDesc("Show spellcheck underlines inside sticky notes (right-click a word to view suggestions).").addToggle((toggle) => {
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
    const mergedSettings = {
      ...DEFAULT_SETTINGS,
      ...rawSettings
    };
    const rawDefaultColor = rawSettings.defaultColor;
    if (isPresetColor(rawDefaultColor) || rawDefaultColor === "custom") {
      mergedSettings.defaultColor = rawDefaultColor;
    } else {
      mergedSettings.defaultColor = DEFAULT_SETTINGS.defaultColor;
    }
    mergedSettings.defaultCustomColor = normalizeHexColor(rawSettings.defaultCustomColor) ?? DEFAULT_CUSTOM_HEX;
    const cleanRecent = [];
    if (Array.isArray(rawSettings.recentCustomColors)) {
      for (const entry of rawSettings.recentCustomColors) {
        const normalized = normalizeHexColor(entry);
        if (normalized && !cleanRecent.includes(normalized)) {
          cleanRecent.push(normalized);
        }
        if (cleanRecent.length >= 6) {
          break;
        }
      }
    }
    mergedSettings.recentCustomColors = cleanRecent;
    this.data.settings = mergedSettings;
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
    const normalizedItemCustom = normalizeHexColor(item.customColor);
    let color;
    let customColor;
    if (isPresetColor(item.color)) {
      color = item.color;
      if (normalizedItemCustom) {
        customColor = normalizedItemCustom;
      }
    } else if (item.color === "custom") {
      color = "custom";
      customColor = normalizedItemCustom ?? this.data.settings.defaultCustomColor;
    } else {
      const hexFromColor = normalizeHexColor(item.color);
      if (hexFromColor) {
        color = "custom";
        customColor = hexFromColor;
      } else {
        color = this.data.settings.defaultColor;
        if (color === "custom") {
          customColor = this.data.settings.defaultCustomColor;
        }
      }
    }
    const sticky = {
      id: typeof item.id === "string" && item.id ? item.id : generateId(),
      text: typeof item.text === "string" ? item.text : "",
      color,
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
    if (customColor) {
      sticky.customColor = customColor;
    }
    return sticky;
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
  recordRecentCustomColor(hex) {
    const normalized = normalizeHexColor(hex);
    if (!normalized) {
      return;
    }
    this.data.settings = {
      ...this.data.settings,
      recentCustomColors: updateRecentCustomColors(this.data.settings.recentCustomColors, normalized)
    };
    this.scheduleSave();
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
    if (this.data.settings.defaultColor === "custom") {
      sticky.customColor = this.data.settings.defaultCustomColor;
    }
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
var StickyTopNotesPlugin = class extends import_obsidian5.Plugin {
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
        if (file instanceof import_obsidian5.TFile) {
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
        if (file instanceof import_obsidian5.TFile) {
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
