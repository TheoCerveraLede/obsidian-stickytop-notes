// src/manager.ts
import { App, FileView, MarkdownView, Notice, WorkspaceLeaf } from "obsidian";
import { StickyColorPickerModal } from "./colorPickerModal";
import type { StickyStore } from "./store";
import { renderStickyWidget, type RenderedStickyHandle } from "./stickyWidget";
import type { StickyNoteData } from "./types";

const ANCHOR_LAYER_CLASS = "st-anchor-layer";
const FLOAT_LAYER_CLASS = "st-float-layer";
const ANCHOR_HOST_CLASS = "st-anchor-host";
const FLOAT_HOST_CLASS = "st-float-host";

export class StickyLeafManager {
  private readonly app: App;
  private readonly store: StickyStore;

  constructor(app: App, store: StickyStore) {
    this.app = app;
    this.store = store;
  }

  private getScrollContainer(view: FileView): HTMLElement {
    if (view instanceof MarkdownView) {
      if (view.getMode() === "source") {
        const cmScroller = view.contentEl.querySelector<HTMLElement>(".markdown-source-view .cm-scroller");
        if (cmScroller) {
          return cmScroller;
        }
      } else {
        const previewView = view.contentEl.querySelector<HTMLElement>(".markdown-preview-view");
        if (previewView) {
          return previewView;
        }
      }
    }

    const pdfContainer = view.contentEl.querySelector<HTMLElement>(".pdf-viewer-container");
    if (pdfContainer) {
      return pdfContainer;
    }

    return view.contentEl;
  }

  private getFloatContainer(view: FileView): HTMLElement {
    return view.contentEl;
  }

  private clearViewLayers(view: FileView): void {
    const anchorLayers = view.contentEl.querySelectorAll(`.${ANCHOR_LAYER_CLASS}`);
    anchorLayers.forEach((el) => el.remove());

    const floatLayers = view.contentEl.querySelectorAll(`.${FLOAT_LAYER_CLASS}`);
    floatLayers.forEach((el) => el.remove());

    const anchorHosts = view.contentEl.querySelectorAll(`.${ANCHOR_HOST_CLASS}`);
    anchorHosts.forEach((el) => el.removeClass(ANCHOR_HOST_CLASS));
    view.contentEl.removeClass(ANCHOR_HOST_CLASS);
    view.contentEl.removeClass(FLOAT_HOST_CLASS);
  }

  syncAllLeaves(focusId?: string): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof FileView) {
        this.syncLeaf(leaf, focusId);
      }
    });
  }

  syncLeaf(leaf: WorkspaceLeaf, focusId?: string): void {
    const view = leaf.view;
    if (!(view instanceof FileView)) {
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

    let focusHandle: RenderedStickyHandle | null = null;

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

  private mountSticky(
    layerEl: HTMLElement,
    view: FileView,
    filePath: string,
    sticky: StickyNoteData
  ): RenderedStickyHandle {
    return renderStickyWidget(layerEl, sticky, {
      getBounds: (isFloating) => {
        const host = isFloating ? this.getFloatContainer(view) : this.getScrollContainer(view);
        return {
          width: Math.max(240, host.clientWidth),
          height: Math.max(200, host.clientHeight),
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
      getMarkdownView: () => (view instanceof MarkdownView ? view : null),
    });
  }

  async createStickyInActiveView(): Promise<void> {
    const view = this.app.workspace.getActiveViewOfType(FileView);
    if (!view || !view.file) {
      new Notice("Open a note first to add a sticky note.");
      return;
    }
    await this.createStickyInView(view);
  }

  async createStickyInView(view: FileView): Promise<void> {
    const file = view.file;
    if (!file) {
      return;
    }

    const scrollHost = this.getScrollContainer(view);
    const existingCount = this.store.getStickies(file.path).length;
    const cascade = (existingCount % 5) * 24;

    const defaultW = this.store.settings.defaultWidth;
    const spawnX = Math.max(24, scrollHost.clientWidth - defaultW - 36 - (existingCount % 3) * 16);
    const spawnY = Math.max(24, scrollHost.scrollTop + 44 + cascade);

    const created = await this.store.createSticky(file.path, { x: spawnX, y: spawnY });
    this.syncAllLeaves(created.id);
  }

  private async toggleFloatMode(view: FileView, filePath: string, stickyId: string): Promise<void> {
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
      // Anchored -> Floating: keep visual position on screen
      nextY = Math.max(16, Math.min(Math.max(16, view.contentEl.clientHeight - 60), sticky.y - scrollTop));
    } else {
      // Floating -> Anchored: lock onto exact spot currently visible in document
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

  async toggleHiddenInActiveView(): Promise<void> {
    const view = this.app.workspace.getActiveViewOfType(FileView);
    if (!view || !view.file) {
      new Notice("Open a note first.");
      return;
    }
    const stickies = this.store.getStickies(view.file.path);
    if (stickies.length === 0) {
      new Notice("This note has no sticky notes.");
      return;
    }
    const hidden = await this.store.toggleHidden(view.file.path);
    this.syncAllLeaves();
    new Notice(hidden ? "Sticky notes hidden for this note." : "Sticky notes shown.");
  }

  async clearActiveView(): Promise<void> {
    const view = this.app.workspace.getActiveViewOfType(FileView);
    if (!view || !view.file) {
      return;
    }
    const count = this.store.getStickies(view.file.path).length;
    if (count === 0) {
      new Notice("This note has no sticky notes.");
      return;
    }
    await this.store.clearNote(view.file.path);
    this.syncAllLeaves();
    new Notice(`Removed ${count} sticky note(s) from this note.`);
  }

  cleanupAll(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof FileView) {
        this.clearViewLayers(leaf.view);
      }
    });
  }
}
