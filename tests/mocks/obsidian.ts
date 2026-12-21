// tests/mocks/obsidian.ts
export class Plugin {
  async loadData(): Promise<unknown> {
    return null;
  }
  async saveData(_data: unknown): Promise<void> {}
}

export class PluginSettingTab {}
export class Modal {}
export class Setting {}
export class ColorComponent {}
export class TextComponent {}
export class App {}
export class MarkdownView {}
export class Menu {}
export class Notice {}
export class FileView {}
export class WorkspaceLeaf {}
export class TFile {}
