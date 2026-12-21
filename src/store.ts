// src/store.ts
import type { Plugin } from "obsidian";
import {
  DEFAULT_CUSTOM_HEX,
  isPresetColor,
  normalizeHexColor,
  updateRecentCustomColors,
} from "./colorUtils";
import { DEFAULT_SETTINGS } from "./settings";
import type { PluginData, StickyColor, StickyNoteData, StickyTopSettings } from "./types";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export class StickyStore {
  private readonly plugin: Plugin;
  private data: PluginData = {
    settings: { ...DEFAULT_SETTINGS },
    notes: {},
    hiddenNotes: {},
  };
  private saveTimer: number | null = null;

  constructor(plugin: Plugin) {
    this.plugin = plugin;
  }

  get settings(): StickyTopSettings {
    return this.data.settings;
  }

  async load(): Promise<void> {
    const raw = (await this.plugin.loadData()) as unknown;
    if (!isRecord(raw)) {
      return;
    }

    const rawSettings = isRecord(raw.settings) ? raw.settings : {};
    const mergedSettings: StickyTopSettings = {
      ...DEFAULT_SETTINGS,
      ...(rawSettings as Partial<StickyTopSettings>),
    };

    const rawDefaultColor = rawSettings.defaultColor;
    if (isPresetColor(rawDefaultColor) || rawDefaultColor === "custom") {
      mergedSettings.defaultColor = rawDefaultColor;
    } else {
      mergedSettings.defaultColor = DEFAULT_SETTINGS.defaultColor;
    }

    mergedSettings.defaultCustomColor =
      normalizeHexColor(rawSettings.defaultCustomColor) ?? DEFAULT_CUSTOM_HEX;

    const cleanRecent: string[] = [];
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
      const cleanNotes: Record<string, StickyNoteData[]> = {};
      for (const [path, list] of Object.entries(raw.notes)) {
        if (Array.isArray(list) && list.length > 0) {
          cleanNotes[path] = list.map((item) => this.normalizeSticky(item));
        }
      }
      this.data.notes = cleanNotes;
    }

    if (isRecord(raw.hiddenNotes)) {
      const cleanHidden: Record<string, boolean> = {};
      for (const [path, hidden] of Object.entries(raw.hiddenNotes)) {
        if (hidden === true) {
          cleanHidden[path] = true;
        }
      }
      this.data.hiddenNotes = cleanHidden;
    }
  }

  private normalizeSticky(raw: unknown): StickyNoteData {
    const item = isRecord(raw) ? raw : {};
    const normalizedItemCustom = normalizeHexColor(item.customColor);

    let color: StickyColor;
    let customColor: string | undefined;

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

    const sticky: StickyNoteData = {
      id: typeof item.id === "string" && item.id ? item.id : generateId(),
      text: typeof item.text === "string" ? item.text : "",
      color,
      fontSize:
        typeof item.fontSize === "number" && Number.isFinite(item.fontSize)
          ? Math.max(9, Math.min(32, item.fontSize))
          : this.data.settings.defaultFontSize,
      x: typeof item.x === "number" && Number.isFinite(item.x) ? Math.max(0, item.x) : 40,
      y: typeof item.y === "number" && Number.isFinite(item.y) ? Math.max(0, item.y) : 40,
      width:
        typeof item.width === "number" && Number.isFinite(item.width)
          ? Math.max(160, item.width)
          : this.data.settings.defaultWidth,
      height:
        typeof item.height === "number" && Number.isFinite(item.height)
          ? Math.max(120, item.height)
          : this.data.settings.defaultHeight,
      zIndex: typeof item.zIndex === "number" && Number.isFinite(item.zIndex) ? item.zIndex : 1,
      floating: item.floating === true,
      collapsed: item.collapsed === true,
      updatedAt:
        typeof item.updatedAt === "number" && Number.isFinite(item.updatedAt)
          ? item.updatedAt
          : Date.now(),
    };

    if (customColor) {
      sticky.customColor = customColor;
    }

    return sticky;
  }

  async flushSave(): Promise<void> {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.plugin.saveData(this.data);
  }

  scheduleSave(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.plugin.saveData(this.data);
    }, 250);
  }

  async updateSettings(patch: Partial<StickyTopSettings>): Promise<void> {
    this.data.settings = {
      ...this.data.settings,
      ...patch,
    };
    await this.flushSave();
  }

  recordRecentCustomColor(hex: string): void {
    const normalized = normalizeHexColor(hex);
    if (!normalized) {
      return;
    }
    this.data.settings = {
      ...this.data.settings,
      recentCustomColors: updateRecentCustomColors(this.data.settings.recentCustomColors, normalized),
    };
    this.scheduleSave();
  }

  getStickies(filePath: string): StickyNoteData[] {
    return this.data.notes[filePath] ?? [];
  }

  isHidden(filePath: string): boolean {
    return this.data.hiddenNotes[filePath] === true;
  }

  async toggleHidden(filePath: string): Promise<boolean> {
    if (this.data.hiddenNotes[filePath]) {
      delete this.data.hiddenNotes[filePath];
      await this.flushSave();
      return false;
    }
    this.data.hiddenNotes[filePath] = true;
    await this.flushSave();
    return true;
  }

  private nextZIndex(filePath: string): number {
    const existing = this.getStickies(filePath);
    let maxZ = 0;
    for (const s of existing) {
      if (s.zIndex > maxZ) {
        maxZ = s.zIndex;
      }
    }
    return maxZ + 1;
  }

  async createSticky(filePath: string, pos: { x: number; y: number }): Promise<StickyNoteData> {
    // Creating a new sticky reveals stickies on this note automatically
    delete this.data.hiddenNotes[filePath];

    const list = this.data.notes[filePath] ?? [];
    const sticky: StickyNoteData = {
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
      updatedAt: Date.now(),
    };

    if (this.data.settings.defaultColor === "custom") {
      sticky.customColor = this.data.settings.defaultCustomColor;
    }

    list.push(sticky);
    this.data.notes[filePath] = list;
    await this.flushSave();
    return sticky;
  }

  updateSticky(
    filePath: string,
    id: string,
    patch: Partial<StickyNoteData>,
    immediate = false
  ): StickyNoteData | null {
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

  bringToFront(filePath: string, id: string): number {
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

  async deleteSticky(filePath: string, id: string): Promise<void> {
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

  async clearNote(filePath: string): Promise<void> {
    delete this.data.notes[filePath];
    delete this.data.hiddenNotes[filePath];
    await this.flushSave();
  }

  async handleRename(oldPath: string, newPath: string): Promise<boolean> {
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

  async handleDelete(filePath: string): Promise<boolean> {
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
}
