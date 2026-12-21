// src/settings.ts
import { App, ColorComponent, PluginSettingTab, Setting, TextComponent, type SettingDefinitionItem } from "obsidian";
import { DEFAULT_CUSTOM_HEX, isPresetColor, parseColorInput } from "./colorUtils";
import type StickyTopNotesPlugin from "./main";
import type { StickyColor, StickyTopSettings } from "./types";

export const DEFAULT_SETTINGS: StickyTopSettings = {
  defaultColor: "yellow",
  defaultCustomColor: DEFAULT_CUSTOM_HEX,
  recentCustomColors: [],
  defaultFontSize: 14,
  defaultWidth: 240,
  defaultHeight: 200,
  confirmDelete: false,
  spellcheck: false,
};

export class StickyTopSettingTab extends PluginSettingTab {
  private readonly plugin: StickyTopNotesPlugin;

  constructor(app: App, plugin: StickyTopNotesPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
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
            custom: "Custom color",
          },
        },
      },
      {
        name: "Default custom color",
        desc: "Hex or RGB color used when Default sticky color is set to Custom color.",
        control: {
          type: "color",
          key: "defaultCustomColor",
          defaultValue: DEFAULT_SETTINGS.defaultCustomColor,
        },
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
            "21": "Extra large (21px)",
          },
        },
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
          step: 10,
        },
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
          step: 10,
        },
      },
      {
        name: "Only delete via menu or confirmation",
        desc: "Require clicking a second time on × to delete non-empty sticky notes.",
        control: {
          type: "toggle",
          key: "confirmDelete",
          defaultValue: DEFAULT_SETTINGS.confirmDelete,
        },
      },
      {
        name: "Spellcheck in sticky notes",
        desc: "Show spellcheck underlines inside sticky notes (right-click a word to view suggestions).",
        control: {
          type: "toggle",
          key: "spellcheck",
          defaultValue: DEFAULT_SETTINGS.spellcheck,
        },
      },
    ];
  }

  getControlValue(key: string): unknown {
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
        return undefined;
    }
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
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
          defaultFontSize: Number.parseInt(String(value), 10) || 14,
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

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const settings = this.plugin.store.settings;

    new Setting(containerEl)
      .setName("Default sticky color")
      .setDesc("Color used for newly created sticky notes.")
      .addDropdown((drop) => {
        drop
          .addOption("yellow", "Yellow")
          .addOption("pink", "Pink")
          .addOption("blue", "Blue")
          .addOption("green", "Green")
          .addOption("purple", "Purple")
          .addOption("custom", "Custom color")
          .setValue(settings.defaultColor)
          .onChange(async (value) => {
            if (isPresetColor(value) || value === "custom") {
              await this.plugin.store.updateSettings({ defaultColor: value as StickyColor });
            }
          });
      });

    let colorPickerRef: ColorComponent | null = null;
    let hexTextRef: TextComponent | null = null;
    let syncingCustomColor = false;

    new Setting(containerEl)
      .setName("Default custom color")
      .setDesc("Pick from the palette or enter a HEX / RGB color (#ffe4b5 or rgb(255, 228, 181)).")
      .addColorPicker((picker) => {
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
      })
      .addText((text) => {
        hexTextRef = text;
        text
          .setPlaceholder("#ffe4b5 or rgb(255, 228, 181)")
          .setValue(settings.defaultCustomColor)
          .onChange(async (value) => {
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

    new Setting(containerEl)
      .setName("Default font size")
      .setDesc("Initial text size inside new sticky notes.")
      .addDropdown((drop) => {
        drop
          .addOption("12", "Small (12px)")
          .addOption("14", "Medium (14px)")
          .addOption("17", "Large (17px)")
          .addOption("21", "Extra large (21px)")
          .setValue(String(settings.defaultFontSize))
          .onChange(async (value) => {
            await this.plugin.store.updateSettings({
              defaultFontSize: Number.parseInt(value, 10) || 14,
            });
          });
      });

    new Setting(containerEl)
      .setName("Default width (px)")
      .setDesc("Width applied to new sticky notes.")
      .addSlider((slider) => {
        slider
          .setLimits(180, 440, 10)
          .setValue(settings.defaultWidth)
          .setDynamicTooltip();

        slider.sliderEl.addEventListener("input", () => {
          void this.plugin.store.updateSettings({ defaultWidth: slider.getValue() });
        });
      });

    new Setting(containerEl)
      .setName("Default height (px)")
      .setDesc("Height applied to new sticky notes.")
      .addSlider((slider) => {
        slider
          .setLimits(140, 420, 10)
          .setValue(settings.defaultHeight)
          .setDynamicTooltip();

        slider.sliderEl.addEventListener("input", () => {
          void this.plugin.store.updateSettings({ defaultHeight: slider.getValue() });
        });
      });

    new Setting(containerEl)
      .setName("Only delete via menu or confirmation")
      .setDesc("Require clicking a second time on × to delete non-empty sticky notes.")
      .addToggle((toggle) => {
        toggle.setValue(settings.confirmDelete).onChange(async (value) => {
          await this.plugin.store.updateSettings({ confirmDelete: value });
        });
      });

    new Setting(containerEl)
      .setName("Spellcheck in sticky notes")
      .setDesc("Show spellcheck underlines inside sticky notes (right-click a word to view suggestions).")
      .addToggle((toggle) => {
        toggle.setValue(settings.spellcheck).onChange(async (value) => {
          await this.plugin.store.updateSettings({ spellcheck: value });
          this.plugin.refresh();
        });
      });
  }
}
