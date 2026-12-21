// tests/store.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CUSTOM_HEX } from "../src/colorUtils";
import { StickyStore } from "../src/store";
import type { Plugin } from "obsidian";

function createFakePlugin(initialData: unknown): { plugin: Plugin; getSaved: () => unknown } {
  let saved: unknown = null;
  const plugin = {
    loadData: async () => initialData,
    saveData: async (data: unknown) => {
      saved = structuredClone(data);
    },
  } as unknown as Plugin;
  return { plugin, getSaved: () => saved };
}

// Minimal window timer shim for Node test runtime
const globalAny = globalThis as Record<string, unknown>;
if (!globalAny.window) {
  globalAny.window = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };
}

describe("StickyStore custom colors & backward compatibility", () => {
  it("loads legacy v1.0.1 data without custom color fields intact", async () => {
    const legacy = {
      settings: {
        defaultColor: "pink",
        defaultFontSize: 17,
        defaultWidth: 260,
        defaultHeight: 220,
        confirmDelete: true,
        spellcheck: true,
      },
      notes: {
        "Study/Note.md": [
          {
            id: "abc12345",
            text: "Legacy sticky",
            color: "yellow",
            fontSize: 14,
            x: 100,
            y: 80,
            width: 240,
            height: 200,
            zIndex: 2,
            floating: false,
            collapsed: false,
            updatedAt: 1700000000000,
          },
        ],
      },
      hiddenNotes: {},
    };

    const { plugin } = createFakePlugin(legacy);
    const store = new StickyStore(plugin);
    await store.load();

    assert.equal(store.settings.defaultColor, "pink");
    assert.equal(store.settings.defaultCustomColor, DEFAULT_CUSTOM_HEX);
    assert.deepEqual(store.settings.recentCustomColors, []);

    const [sticky] = store.getStickies("Study/Note.md");
    assert.equal(sticky.id, "abc12345");
    assert.equal(sticky.color, "yellow");
    assert.equal(sticky.customColor, undefined);
    assert.equal(sticky.text, "Legacy sticky");
  });

  it("normalizes custom colors, direct hex colors, and recent colors", async () => {
    const raw = {
      settings: {
        defaultColor: "custom",
        defaultCustomColor: "#0F8",
        recentCustomColors: ["#ABC", "#112233", "not-hex", "#aabbcc", "#445566", "#778899", "#990000", "#101010"],
      },
      notes: {
        "A.md": [
          { id: "1", text: "ok", color: "custom", customColor: "#123" },
          { id: "2", text: "fallback", color: "custom", customColor: "invalid" },
          { id: "3", text: "hex-direct", color: "#334455" },
          { id: "4", text: "bad-color", color: "nope" },
        ],
      },
    };

    const { plugin } = createFakePlugin(raw);
    const store = new StickyStore(plugin);
    await store.load();

    assert.equal(store.settings.defaultColor, "custom");
    assert.equal(store.settings.defaultCustomColor, "#00ff88");
    assert.deepEqual(store.settings.recentCustomColors, [
      "#aabbcc",
      "#112233",
      "#445566",
      "#778899",
      "#990000",
      "#101010",
    ]);

    const stickies = store.getStickies("A.md");
    assert.equal(stickies[0].color, "custom");
    assert.equal(stickies[0].customColor, "#112233");
    assert.equal(stickies[1].color, "custom");
    assert.equal(stickies[1].customColor, "#00ff88");
    assert.equal(stickies[2].color, "custom");
    assert.equal(stickies[2].customColor, "#334455");
    assert.equal(stickies[3].color, "custom");
    assert.equal(stickies[3].customColor, "#00ff88");
  });

  it("creates new stickies with defaultCustomColor when defaultColor is custom", async () => {
    const { plugin, getSaved } = createFakePlugin(null);
    const store = new StickyStore(plugin);
    await store.load();

    await store.updateSettings({ defaultColor: "custom", defaultCustomColor: "#2b3a55" });
    const created = await store.createSticky("Notes/Test.md", { x: 40, y: 60 });

    assert.equal(created.color, "custom");
    assert.equal(created.customColor, "#2b3a55");

    store.recordRecentCustomColor("#2b3a55");
    await store.flushSave();
    const saved = getSaved() as { settings: { recentCustomColors: string[] } };
    assert.deepEqual(saved.settings.recentCustomColors, ["#2b3a55"]);
  });
});
