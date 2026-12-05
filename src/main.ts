// src/main.ts
import { Plugin, TFile } from "obsidian";
import { StickyLeafManager } from "./manager";
import { StickyTopSettingTab } from "./settings";
import { StickyStore } from "./store";

export default class StickyTopNotesPlugin extends Plugin {
  store!: StickyStore;
  private manager!: StickyLeafManager;

  async onload(): Promise<void> {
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
      },
    });

    this.addCommand({
      id: "toggle-note-stickies",
      name: "Toggle sticky notes visibility in current note",
      callback: () => {
        void this.manager.toggleHiddenInActiveView();
      },
    });

    this.addCommand({
      id: "clear-note-stickies",
      name: "Delete all sticky notes in current note",
      callback: () => {
        void this.manager.clearActiveView();
      },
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
        if (file instanceof TFile) {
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
        if (file instanceof TFile) {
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

  refresh(): void {
    this.manager.syncAllLeaves();
  }

  onunload(): void {
    void this.store.flushSave();
    this.manager.cleanupAll();
  }
}
