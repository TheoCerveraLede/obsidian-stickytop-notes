// src/stickyWidget.ts
import { MarkdownView, Menu, Notice } from "obsidian";
import {
  buildClearCustomColorCssProps,
  buildCustomColorCssProps,
  resolveInitialCustomHex,
} from "./colorUtils";
import type { StickyNoteData, StickyPresetColor } from "./types";

const COLOR_LABELS: ReadonlyArray<{ id: StickyPresetColor; label: string }> = [
  { id: "yellow", label: "Yellow" },
  { id: "pink", label: "Pink" },
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "purple", label: "Purple" },
];

const FONT_PRESETS: ReadonlyArray<{ size: number; label: string }> = [
  { size: 12, label: "Small (12px)" },
  { size: 14, label: "Medium (14px)" },
  { size: 17, label: "Large (17px)" },
  { size: 21, label: "Extra large (21px)" },
];

export interface StickyWidgetCallbacks {
  getBounds: (floating: boolean) => { width: number; height: number };
  confirmDelete: () => boolean;
  spellcheck: () => boolean;
  getDefaultCustomColor: () => string;
  openCustomColorPicker: (currentHex: string, onPick: (hex: string) => void) => void;
  onBringToFront: () => number;
  onUpdate: (patch: Partial<StickyNoteData>, immediate?: boolean) => void;
  onToggleFloat: () => void;
  onCreateNew: () => void;
  onDelete: () => void;
  getMarkdownView: () => MarkdownView | null;
}

export interface RenderedStickyHandle {
  rootEl: HTMLElement;
  focusEditor: () => void;
}

function applyGeometryProps(el: HTMLElement, data: StickyNoteData): void {
  el.setCssProps({
    "--st-x": `${Math.round(data.x)}px`,
    "--st-y": `${Math.round(data.y)}px`,
    "--st-w": `${Math.round(data.width)}px`,
    "--st-h": `${Math.round(data.height)}px`,
    "--st-z": String(data.zIndex),
    "--st-font-size": `${data.fontSize}px`,
  });
}

function applyColorProps(el: HTMLElement, data: StickyNoteData, defaultCustomColor: string): void {
  if (data.color === "custom") {
    const hex = resolveInitialCustomHex(data.color, data.customColor, defaultCustomColor);
    el.setCssProps(buildCustomColorCssProps(hex));
  } else {
    el.setCssProps(buildClearCustomColorCssProps());
  }
}

function buildCollapsedPreview(text: string): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed) {
    return "Sticky note";
  }
  return trimmed.length > 26 ? `${trimmed.slice(0, 26)}…` : trimmed;
}

/**
 * Renders a single draggable, resizable pastel sticky note card inside the given layer.
 */
export function renderStickyWidget(
  layerEl: HTMLElement,
  sticky: StickyNoteData,
  callbacks: StickyWidgetCallbacks
): RenderedStickyHandle {
  const root = layerEl.createDiv({
    cls: buildRootClasses(sticky),
  });
  root.setAttr("data-sticky-id", sticky.id);
  applyGeometryProps(root, sticky);
  applyColorProps(root, sticky, callbacks.getDefaultCustomColor());

  // Bring to front on any interaction
  root.addEventListener("pointerdown", () => {
    const nextZ = callbacks.onBringToFront();
    sticky.zIndex = nextZ;
    applyGeometryProps(root, sticky);
  });

  // Top draggable bar
  const topbar = root.createDiv({ cls: "st-topbar" });
  const dragArea = topbar.createDiv({ cls: "st-drag-area" });

  const statusTag = dragArea.createSpan({ cls: "st-topbar-tag" });
  const updateTopbarLabel = (): void => {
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
    text: "⋯",
    type: "button",
  });
  menuBtn.setAttr("aria-label", "Sticky note options");

  const closeBtn = actions.createEl("button", {
    cls: "clickable-icon st-topbar-btn st-close-btn",
    text: "×",
    type: "button",
  });
  closeBtn.setAttr("aria-label", "Delete sticky note");

  // Body + textarea
  const body = root.createDiv({ cls: "st-body" });
  const spellEnabled = callbacks.spellcheck();
  const textarea = body.createEl("textarea", {
    cls: "st-textarea",
    placeholder: "Write a sticky note...",
  });
  textarea.value = sticky.text;
  textarea.spellcheck = spellEnabled;
  textarea.setAttr("spellcheck", spellEnabled ? "true" : "false");
  textarea.setAttr("aria-label", "Sticky note text");

  // Allow Electron/Obsidian's native textarea context menu (for Cut/Copy/Paste & Spellcheck suggestions)
  // without the parent Markdown editor swallowing or replacing the event.
  textarea.addEventListener("contextmenu", (ev: MouseEvent) => {
    ev.stopPropagation();
  });

  // Resize corner grip
  const grip = root.createDiv({ cls: "st-resize-grip" });
  grip.setAttr("aria-label", "Resize sticky note");

  // --- Text editing ---
  textarea.addEventListener("input", () => {
    sticky.text = textarea.value;
    callbacks.onUpdate({ text: textarea.value }, false);
    if (sticky.collapsed) {
      updateTopbarLabel();
    }
  });

  textarea.addEventListener("keydown", (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.stopPropagation();
      textarea.blur();
    }
  });

  // --- Delete confirmation state ---
  let pendingConfirm = false;
  let confirmTimer: number | null = null;
  closeBtn.addEventListener("click", (ev: MouseEvent) => {
    ev.stopPropagation();
    if (callbacks.confirmDelete() && sticky.text.trim().length > 0 && !pendingConfirm) {
      pendingConfirm = true;
      closeBtn.addClass("is-confirm");
      new Notice("Click × again to delete this sticky note.");
      confirmTimer = window.setTimeout(() => {
        pendingConfirm = false;
        closeBtn.removeClass("is-confirm");
      }, 3000);
      return;
    }
    if (confirmTimer !== null) {
      window.clearTimeout(confirmTimer);
    }
    callbacks.onDelete();
  });

  // --- Options menu (native Obsidian Menu) ---
  menuBtn.addEventListener("click", (ev: MouseEvent) => {
    ev.stopPropagation();
    const menu = new Menu();

    menu.addItem((item) => {
      item
        .setTitle("New sticky note")
        .setIcon("plus")
        .onClick(() => callbacks.onCreateNew());
    });

    menu.addItem((item) => {
      item
        .setTitle("Float on screen (stay visible while scrolling)")
        .setIcon("pin")
        .setChecked(sticky.floating)
        .onClick(() => callbacks.onToggleFloat());
    });

    menu.addSeparator();

    for (const c of COLOR_LABELS) {
      menu.addItem((item) => {
        item
          .setTitle(`Color: ${c.label}`)
          .setChecked(sticky.color === c.id)
          .onClick(() => {
            sticky.color = c.id;
            root.setAttr("class", buildRootClasses(sticky));
            applyColorProps(root, sticky, callbacks.getDefaultCustomColor());
            callbacks.onUpdate({ color: c.id }, true);
          });
      });
    }

    menu.addItem((item) => {
      const isCustom = sticky.color === "custom";
      const customLabel =
        isCustom && sticky.customColor
          ? `Color: Custom (${sticky.customColor.toUpperCase()})…`
          : "Color: Custom…";
      item
        .setTitle(customLabel)
        .setIcon("palette")
        .setChecked(isCustom)
        .onClick(() => {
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
        item
          .setTitle(`Font size: ${preset.label}`)
          .setChecked(sticky.fontSize === preset.size)
          .onClick(() => {
            sticky.fontSize = preset.size;
            applyGeometryProps(root, sticky);
            callbacks.onUpdate({ fontSize: preset.size }, true);
          });
      });
    }

    menu.addSeparator();

    menu.addItem((item) => {
      item
        .setTitle(sticky.collapsed ? "Restore size" : "Minimize")
        .setIcon(sticky.collapsed ? "maximize-2" : "minimize-2")
        .onClick(() => {
          sticky.collapsed = !sticky.collapsed;
          root.setAttr("class", buildRootClasses(sticky));
          updateTopbarLabel();
          callbacks.onUpdate({ collapsed: sticky.collapsed }, true);
        });
    });

    menu.addItem((item) => {
      item
        .setTitle("Copy text")
        .setIcon("copy")
        .onClick(() => {
          void navigator.clipboard
            .writeText(sticky.text)
            .then(() => new Notice("Copied sticky note text."))
            .catch(() => new Notice("Unable to copy to clipboard."));
        });
    });

    const mdView = callbacks.getMarkdownView();
    if (mdView) {
      menu.addItem((item) => {
        item
          .setTitle("Insert text into note")
          .setIcon("file-input")
          .onClick(() => {
            const content = sticky.text.trim();
            if (!content) {
              new Notice("Sticky note is empty.");
              return;
            }
            const cursor = mdView.editor.getCursor();
            mdView.editor.replaceRange(`${content}\n`, cursor);
            new Notice("Inserted sticky text into note.");
          });
      });
    }

    menu.addSeparator();

    menu.addItem((item) => {
      item
        .setTitle("Delete sticky note")
        .setIcon("trash")
        .onClick(() => callbacks.onDelete());
    });

    menu.showAtMouseEvent(ev);
  });

  // Double-click top bar to minimize/restore
  dragArea.addEventListener("dblclick", (ev: MouseEvent) => {
    ev.stopPropagation();
    sticky.collapsed = !sticky.collapsed;
    root.setAttr("class", buildRootClasses(sticky));
    updateTopbarLabel();
    callbacks.onUpdate({ collapsed: sticky.collapsed }, true);
  });

  // --- Dragging via topbar ---
  let dragStartX = 0;
  let dragStartY = 0;
  let origX = sticky.x;
  let origY = sticky.y;
  let isDragging = false;

  topbar.addEventListener("pointerdown", (ev: PointerEvent) => {
    if (ev.button !== 0) {
      return;
    }
    const target = ev.target as HTMLElement | null;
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

  topbar.addEventListener("pointermove", (ev: PointerEvent) => {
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

  const endDrag = (ev: PointerEvent): void => {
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

  // --- Resizing via bottom-right grip ---
  let resizeStartX = 0;
  let resizeStartY = 0;
  let origW = sticky.width;
  let origH = sticky.height;
  let isResizing = false;

  grip.addEventListener("pointerdown", (ev: PointerEvent) => {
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

  grip.addEventListener("pointermove", (ev: PointerEvent) => {
    if (!isResizing) {
      return;
    }
    const nextW = Math.max(160, Math.round(origW + (ev.clientX - resizeStartX)));
    const nextH = Math.max(120, Math.round(origH + (ev.clientY - resizeStartY)));
    sticky.width = nextW;
    sticky.height = nextH;
    applyGeometryProps(root, sticky);
  });

  const endResize = (ev: PointerEvent): void => {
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
    },
  };
}

function buildRootClasses(sticky: StickyNoteData): string {
  const classes = ["st-note", `st-color-${sticky.color}`];
  if (sticky.floating) {
    classes.push("is-floating");
  }
  if (sticky.collapsed) {
    classes.push("is-collapsed");
  }
  return classes.join(" ");
}
