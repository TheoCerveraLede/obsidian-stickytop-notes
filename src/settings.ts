// src/settings.ts
import { App, PluginSettingTab, Setting } from "obsidian";
import type StickyTopNotesPlugin from "./main";
import type { StickyColor, StickyTopSettings } from "./types";

export const DEFAULT_SETTINGS: StickyTopSettings = {
  defaultColor: "yellow",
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

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const settings = this.plugin.store.settings;

    new Setting(containerEl)
      .setName("Default sticky color")
      .setDesc("Pastel color used for newly created sticky notes.")
      .addDropdown((drop) => {
        drop
          .addOption("yellow", "Yellow")
          .addOption("pink", "Pink")
          .addOption("blue", "Blue")
          .addOption("green", "Green")
          .addOption("purple", "Purple")
          .setValue(settings.defaultColor)
          .onChange(async (value) => {
            await this.plugin.store.updateSettings({ defaultColor: value as StickyColor });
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
