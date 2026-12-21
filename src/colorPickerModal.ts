// src/colorPickerModal.ts
import { App, Modal } from "obsidian";
import {
  PRESET_COLORS,
  PRESET_HEX_MAP,
  buildCustomColorCssProps,
  hexToRgb,
  normalizeHexColor,
  parseColorInput,
  rgbToHex,
} from "./colorUtils";

const PRESET_NAMES: Record<(typeof PRESET_COLORS)[number], string> = {
  yellow: "Yellow",
  pink: "Pink",
  blue: "Blue",
  green: "Green",
  purple: "Purple",
};

export class StickyColorPickerModal extends Modal {
  private currentHex: string;
  private readonly recentColors: readonly string[];
  private readonly onApply: (hex: string) => void;
  private isValid = true;

  constructor(
    app: App,
    initialColor: string,
    recentColors: readonly string[],
    onApply: (hex: string) => void
  ) {
    super(app);
    this.currentHex = normalizeHexColor(initialColor) ?? "#ffe4b5";
    this.recentColors = recentColors;
    this.onApply = onApply;
  }

  onOpen(): void {
    const { contentEl, modalEl, titleEl } = this;
    contentEl.empty();
    modalEl.addClass("st-color-modal");
    titleEl.setText("Custom sticky color");

    // 1. Live preview card
    const previewEl = contentEl.createDiv({ cls: "st-color-preview" });
    const previewTopbar = previewEl.createDiv({ cls: "st-color-preview-topbar" });
    previewTopbar.createSpan({ cls: "st-color-preview-tag", text: "Preview" });
    const previewActions = previewTopbar.createDiv({ cls: "st-color-preview-actions" });
    previewActions.createSpan({ text: "⋯" });
    previewActions.createSpan({ text: "×" });
    previewEl.createDiv({
      cls: "st-color-preview-body",
      text: "Sample sticky note text with automatic contrast.",
    });

    // 2. Native palette + HEX/RGB text input
    const pickerRow = contentEl.createDiv({ cls: "st-color-picker-row" });

    const nativeInput = pickerRow.createEl("input", {
      cls: "st-color-native",
      type: "color",
    });
    nativeInput.setAttr("aria-label", "Color palette");
    nativeInput.value = this.currentHex;

    const hexWrap = pickerRow.createDiv({ cls: "st-color-hex-wrap" });
    hexWrap.createSpan({ cls: "st-color-field-label", text: "HEX (or rgb)" });
    const hexInput = hexWrap.createEl("input", {
      cls: "st-color-hex-input",
      type: "text",
      placeholder: "#ffe4b5 or rgb(255, 228, 181)",
    });
    hexInput.value = this.currentHex;

    const errorEl = contentEl.createDiv({ cls: "st-color-error is-hidden" });

    // 3. RGB channel inputs
    const rgbRow = contentEl.createDiv({ cls: "st-color-rgb-row" });
    const rgbInputs: Record<"r" | "g" | "b", HTMLInputElement> = {
      r: this.createRgbField(rgbRow, "R"),
      g: this.createRgbField(rgbRow, "G"),
      b: this.createRgbField(rgbRow, "B"),
    };

    // Helpers
    const applyBtnRef: { el: HTMLButtonElement | null } = { el: null };

    const setValidityError = (message: string | null): void => {
      if (message) {
        this.isValid = false;
        hexInput.addClass("is-invalid");
        errorEl.setText(message);
        errorEl.removeClass("is-hidden");
        if (applyBtnRef.el) {
          applyBtnRef.el.disabled = true;
        }
      } else {
        this.isValid = true;
        hexInput.removeClass("is-invalid");
        errorEl.setText("");
        errorEl.addClass("is-hidden");
        if (applyBtnRef.el) {
          applyBtnRef.el.disabled = false;
        }
      }
    };

    const syncUi = (hex: string, source: "init" | "native" | "hex" | "rgb" | "swatch"): void => {
      this.currentHex = hex;
      previewEl.setCssProps(buildCustomColorCssProps(hex));

      if (source !== "native") {
        nativeInput.value = hex;
      }
      if (source !== "hex") {
        hexInput.value = hex;
      }
      if (source !== "rgb") {
        const rgb = hexToRgb(hex);
        rgbInputs.r.value = String(rgb.r);
        rgbInputs.g.value = String(rgb.g);
        rgbInputs.b.value = String(rgb.b);
      }
      setValidityError(null);
    };

    const submit = (): void => {
      if (!this.isValid) {
        return;
      }
      this.onApply(this.currentHex);
      this.close();
    };

    nativeInput.addEventListener("input", () => {
      const parsed = normalizeHexColor(nativeInput.value);
      if (parsed) {
        syncUi(parsed, "native");
      }
    });

    hexInput.addEventListener("input", () => {
      const parsed = parseColorInput(hexInput.value);
      if (parsed) {
        syncUi(parsed, "hex");
      } else {
        setValidityError("Enter a valid HEX (#ffe4b5) or RGB (rgb(255, 228, 181)).");
      }
    });

    hexInput.addEventListener("keydown", (ev: KeyboardEvent) => {
      if (ev.key === "Enter" && this.isValid) {
        ev.preventDefault();
        submit();
      }
    });

    const handleRgbInput = (): void => {
      const r = Number.parseInt(rgbInputs.r.value, 10);
      const g = Number.parseInt(rgbInputs.g.value, 10);
      const b = Number.parseInt(rgbInputs.b.value, 10);

      if (
        Number.isNaN(r) ||
        Number.isNaN(g) ||
        Number.isNaN(b) ||
        r < 0 ||
        r > 255 ||
        g < 0 ||
        g > 255 ||
        b < 0 ||
        b > 255
      ) {
        setValidityError("RGB channels must be integers between 0 and 255.");
        return;
      }

      syncUi(rgbToHex(r, g, b), "rgb");
    };

    for (const key of ["r", "g", "b"] as const) {
      rgbInputs[key].addEventListener("input", handleRgbInput);
      rgbInputs[key].addEventListener("keydown", (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && this.isValid) {
          ev.preventDefault();
          submit();
        }
      });
    }

    // 4. Preset & Recent Swatches
    const swatchesGroup = contentEl.createDiv({ cls: "st-color-swatches-group" });
    swatchesGroup.createDiv({ cls: "st-color-field-label", text: "Presets" });
    const presetRow = swatchesGroup.createDiv({ cls: "st-color-swatches" });
    for (const preset of PRESET_COLORS) {
      const hex = PRESET_HEX_MAP[preset];
      const btn = presetRow.createEl("button", {
        cls: "st-color-swatch",
        type: "button",
      });
      btn.setCssProps({ "--st-swatch": hex });
      btn.setAttr("aria-label", `${PRESET_NAMES[preset]} (${hex})`);
      btn.setAttr("title", `${PRESET_NAMES[preset]} (${hex})`);
      btn.addEventListener("click", () => syncUi(hex, "swatch"));
    }

    if (this.recentColors.length > 0) {
      swatchesGroup.createDiv({ cls: "st-color-field-label", text: "Recent" });
      const recentRow = swatchesGroup.createDiv({ cls: "st-color-swatches" });
      for (const hex of this.recentColors) {
        const btn = recentRow.createEl("button", {
          cls: "st-color-swatch",
          type: "button",
        });
        btn.setCssProps({ "--st-swatch": hex });
        btn.setAttr("aria-label", `Recent color ${hex}`);
        btn.setAttr("title", hex);
        btn.addEventListener("click", () => syncUi(hex, "swatch"));
      }
    }

    // 5. Footer actions
    const footer = contentEl.createDiv({ cls: "st-color-modal-footer" });
    const cancelBtn = footer.createEl("button", {
      text: "Cancel",
      type: "button",
    });
    cancelBtn.addEventListener("click", () => this.close());

    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "Apply color",
      type: "button",
    });
    applyBtn.addEventListener("click", submit);
    applyBtnRef.el = applyBtn;

    // Initial render
    syncUi(this.currentHex, "init");
  }

  private createRgbField(parent: HTMLElement, label: string): HTMLInputElement {
    const field = parent.createDiv({ cls: "st-color-rgb-field" });
    field.createSpan({ cls: "st-color-field-label", text: label });
    const input = field.createEl("input", {
      cls: "st-color-rgb-input",
      type: "number",
    });
    input.setAttr("min", "0");
    input.setAttr("max", "255");
    input.setAttr("step", "1");
    input.setAttr("aria-label", `${label} channel (0-255)`);
    return input;
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
