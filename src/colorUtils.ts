// src/colorUtils.ts
import type { StickyColor, StickyPresetColor } from "./types";

export const PRESET_COLORS: readonly StickyPresetColor[] = [
  "yellow",
  "pink",
  "blue",
  "green",
  "purple",
];

export const PRESET_HEX_MAP: Record<StickyPresetColor, string> = {
  yellow: "#fff3a3",
  pink: "#ffd1dc",
  blue: "#cfe8ff",
  green: "#d4f5c7",
  purple: "#e5d4ff",
};

export const DEFAULT_CUSTOM_HEX = "#ffe4b5";

const PRESET_COLOR_SET = new Set<string>(PRESET_COLORS);

export const CUSTOM_COLOR_CSS_KEYS = [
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
  "--st-close-hover-ink",
] as const;

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function isPresetColor(value: unknown): value is StickyPresetColor {
  return typeof value === "string" && PRESET_COLOR_SET.has(value);
}

export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim().toLowerCase();
  const raw = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-f]{3}$/.test(raw)) {
    const expanded = raw
      .split("")
      .map((ch) => `${ch}${ch}`)
      .join("");
    return `#${expanded}`;
  }
  if (/^[0-9a-f]{6}$/.test(raw)) {
    return `#${raw}`;
  }
  return null;
}

export function hexToRgb(hex: string): RgbColor {
  const normalized = normalizeHexColor(hex) ?? DEFAULT_CUSTOM_HEX;
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
  return { r, g, b };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number): string => clampByte(value).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Parses either a HEX color (#rgb / #rrggbb / rrggbb) or an RGB color
 * ("rgb(r, g, b)", "r, g, b", or "r g b" with integer channels 0..255).
 */
export function parseColorInput(input: string): string | null {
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

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2.x relative luminance (0 = pure black, 1 = pure white). */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function isDarkColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.36;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const t = Math.max(0, Math.min(1, weightB));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

export function buildCustomColorCssProps(hex: string): Record<string, string> {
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
      "--st-close-hover-ink": "#fecaca",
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
    "--st-close-hover-ink": "#b91c1c",
  };
}

export function buildClearCustomColorCssProps(): Record<string, string> {
  const props: Record<string, string> = {};
  for (const key of CUSTOM_COLOR_CSS_KEYS) {
    props[key] = "";
  }
  return props;
}

export function resolveInitialCustomHex(
  stickyColor: StickyColor,
  stickyCustomColor: string | undefined,
  defaultCustomColor: string
): string {
  const normalizedCustom = normalizeHexColor(stickyCustomColor);
  if (normalizedCustom) {
    return normalizedCustom;
  }
  if (isPresetColor(stickyColor)) {
    return PRESET_HEX_MAP[stickyColor];
  }
  return normalizeHexColor(defaultCustomColor) ?? DEFAULT_CUSTOM_HEX;
}

export function updateRecentCustomColors(
  existing: readonly string[],
  hex: string,
  max = 6
): string[] {
  const normalized = normalizeHexColor(hex);
  const result: string[] = [];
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
