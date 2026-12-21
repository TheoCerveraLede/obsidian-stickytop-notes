// src/types.ts

export type StickyPresetColor = "yellow" | "pink" | "blue" | "green" | "purple";
export type StickyColor = StickyPresetColor | "custom";

export interface StickyNoteData {
  id: string;
  text: string;
  color: StickyColor;
  /** Normalized 6-digit hex color (#rrggbb) used when color === "custom". */
  customColor?: string;
  fontSize: number;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  /** False by default: sticky stays anchored at (x, y) inside the note and scrolls with it. */
  floating: boolean;
  collapsed: boolean;
  updatedAt: number;
}

export interface StickyTopSettings {
  defaultColor: StickyColor;
  defaultCustomColor: string;
  recentCustomColors: string[];
  defaultFontSize: number;
  defaultWidth: number;
  defaultHeight: number;
  confirmDelete: boolean;
  spellcheck: boolean;
}

export interface PluginData {
  settings: StickyTopSettings;
  /** Map from vault-relative file path -> stickies attached strictly to that note. */
  notes: Record<string, StickyNoteData[]>;
  /** Notes whose stickies are temporarily hidden by the user. */
  hiddenNotes: Record<string, boolean>;
}
