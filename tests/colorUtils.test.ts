// tests/colorUtils.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CUSTOM_COLOR_CSS_KEYS,
  DEFAULT_CUSTOM_HEX,
  PRESET_HEX_MAP,
  buildClearCustomColorCssProps,
  buildCustomColorCssProps,
  hexToRgb,
  isDarkColor,
  isPresetColor,
  mixHex,
  normalizeHexColor,
  parseColorInput,
  resolveInitialCustomHex,
  rgbToHex,
  updateRecentCustomColors,
} from "../src/colorUtils";

describe("colorUtils", () => {
  it("normalizes 3-digit and 6-digit hex strings", () => {
    assert.equal(normalizeHexColor("#ABC"), "#aabbcc");
    assert.equal(normalizeHexColor("f0a"), "#ff00aa");
    assert.equal(normalizeHexColor(" #112233 "), "#112233");
    assert.equal(normalizeHexColor("445566"), "#445566");
    assert.equal(normalizeHexColor("#12345"), null);
    assert.equal(normalizeHexColor("not-a-color"), null);
    assert.equal(normalizeHexColor(123), null);
  });

  it("converts between hex and rgb accurately", () => {
    assert.deepEqual(hexToRgb("#ffe4b5"), { r: 255, g: 228, b: 181 });
    assert.equal(rgbToHex(255, 228, 181), "#ffe4b5");
    assert.equal(rgbToHex(0, 15, 255), "#000fff");
    assert.equal(rgbToHex(-10, 300, 127.6), "#00ff80");
  });

  it("parses HEX and RGB color input formats", () => {
    assert.equal(parseColorInput("#abc"), "#aabbcc");
    assert.equal(parseColorInput("#1A2B3C"), "#1a2b3c");
    assert.equal(parseColorInput("rgb(255, 128, 0)"), "#ff8000");
    assert.equal(parseColorInput("RGB(10, 20, 30)"), "#0a141e");
    assert.equal(parseColorInput("12, 34, 56"), "#0c2238");
    assert.equal(parseColorInput("12 34 56"), "#0c2238");
    assert.equal(parseColorInput("rgb(256, 0, 0)"), null);
    assert.equal(parseColorInput("rgb(-1, 0, 0)"), null);
    assert.equal(parseColorInput("   "), null);
    assert.equal(parseColorInput("purple"), null);
  });

  it("detects preset colors correctly", () => {
    assert.equal(isPresetColor("yellow"), true);
    assert.equal(isPresetColor("purple"), true);
    assert.equal(isPresetColor("custom"), false);
    assert.equal(isPresetColor("#fff3a3"), false);
  });

  it("computes dark vs light contrast CSS variables", () => {
    assert.equal(isDarkColor("#111827"), true);
    assert.equal(isDarkColor("#fff3a3"), false);

    const darkProps = buildCustomColorCssProps("#111827");
    assert.equal(darkProps["--st-bg"], "#111827");
    assert.equal(darkProps["--st-ink"], "#f5f7fa");
    assert.equal(darkProps["--st-selection-ink"], "#ffffff");
    for (const key of CUSTOM_COLOR_CSS_KEYS) {
      assert.equal(typeof darkProps[key], "string");
      assert.ok(darkProps[key].length > 0, `expected non-empty ${key}`);
    }

    const lightProps = buildCustomColorCssProps("#fef3c7");
    assert.equal(lightProps["--st-bg"], "#fef3c7");
    assert.equal(lightProps["--st-ink"], "#1f2328");
    assert.equal(lightProps["--st-border"], mixHex("#fef3c7", "#000000", 0.22));
  });

  it("builds empty clear props for all custom CSS keys", () => {
    const cleared = buildClearCustomColorCssProps();
    for (const key of CUSTOM_COLOR_CSS_KEYS) {
      assert.equal(cleared[key], "");
    }
    assert.equal(Object.keys(cleared).length, CUSTOM_COLOR_CSS_KEYS.length);
  });

  it("resolves initial custom color from sticky or default", () => {
    assert.equal(resolveInitialCustomHex("custom", "#123456", "#abcdef"), "#123456");
    assert.equal(resolveInitialCustomHex("blue", undefined, "#abcdef"), PRESET_HEX_MAP.blue);
    assert.equal(resolveInitialCustomHex("custom", undefined, "#abcdef"), "#abcdef");
    assert.equal(resolveInitialCustomHex("custom", "xyz", "also-invalid"), DEFAULT_CUSTOM_HEX);
  });

  it("deduplicates and caps recent custom colors", () => {
    const next = updateRecentCustomColors(
      ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666", "invalid"],
      "#333333"
    );
    assert.deepEqual(next, ["#333333", "#111111", "#222222", "#444444", "#555555", "#666666"]);

    const added = updateRecentCustomColors(["#111111", "#222222"], "#abc", 2);
    assert.deepEqual(added, ["#aabbcc", "#111111"]);
  });
});
