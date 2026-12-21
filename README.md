# StickyTop Notes

Place **draggable, resizable pastel sticky notes / post it** anchored directly inside your Obsidian notes — with an optional per-sticky **Float on screen** mode, inspired by the desktop app [StickyTop](https://github.com/TheoCerveraLede/StickyTop).

> **Author:** [TheoCerveraLede](https://github.com/TheoCerveraLede) · **GitHub Repository:** [obsidian-stickytop-notes](https://github.com/TheoCerveraLede/obsidian-stickytop-notes)

---

## Showcase

### Anchored by Default vs. Optional Float on Screen
Stickies stay locked at their exact `(x, y)` coordinates inside your note when scrolling. Need a reminder to follow you down a long document? Toggle **Float on screen** from the `⋯` menu for that specific sticky — still bound only to its parent note.

![Anchored vs Floating Sticky Notes](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-stickytop-notes/main/docs/media/anchored-vs-floating.gif)

### Move Like Desktop Windows & Pick from 5 Pastel Colors
Drag stickies anywhere over your note, resize from the corner grip, minimize them into compact header bars, and color-code them (`Yellow`, `Pink`, `Blue`, `Green`, `Purple`).

![Moving and Coloring Multiple Sticky Notes](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-stickytop-notes/main/docs/media/multi-color-drag.gif)

### Quick Creation, Live Editing & Font Presets
Spawn a sticky from the left Ribbon or Command Palette, type cleanly without dark hover artifacts or unwanted red underlines, and adjust font size (`Small`, `Medium`, `Large`, `Extra large`).

![Creating and Styling a Sticky Note](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-stickytop-notes/main/docs/media/create-and-style.gif)

### Clean Workspace Overview
![StickyTop Notes Overview](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-stickytop-notes/main/docs/media/stickytop-overview.png)

---

## Key Features

- **Strictly Per-Note (No Global Clutter):** Every sticky note belongs to a single file path — switch notes and each page shows only its own stickies.
- **Anchored in Place (`floating: false` by default):** Stickies save their exact `(x, y)` coordinates in your note and scroll naturally with the document in both **Live Preview** and **Reading View** (as well as PDFs).
- **Optional Per-Sticky Floating Mode:** Enable **Float on screen** via `⋯` whenever you want one sticky to stay pinned over the viewport while scrolling that note. Toggling converts coordinates smoothly without jumping.
- **Follows File Renames & Deletions:** Automatically updates internal bindings if you rename, move, or delete a note in Obsidian.
- **StickyTop Aesthetic & Controls:**
  - Minimalist draggable top bar with transparent `⋯` options menu and `×` close button.
  - **5 classic pastel colors:** `Yellow`, `Pink`, `Blue`, `Green`, `Purple`.
  - **Custom color picker:** Pick any color via the visual palette, HEX (`#rrggbb` / `#rgb`), or RGB inputs — with automatic dark/light text contrast, live preview, and recent color swatches.
  - **4 font size presets:** `12px`, `14px`, `17px`, `21px`.
  - Corner resize grip (`min 160 × 120 px`), double-click top bar to minimize/restore, copy text, and **Insert text into note** at cursor.
  - Clean writing experience: spellcheck underlines are off by default (with an optional setting to enable spellcheck + native right-click suggestions).

---

## Usage & Commands

- **Ribbon Icon:** Click the sticky note icon in the left ribbon to add a sticky to the active note.
- **Sticky Menu (`⋯`):**
  - `New sticky note`
  - `Float on screen (stay visible while scrolling)`
  - `Color` (`Yellow`, `Pink`, `Blue`, `Green`, `Purple`, `Custom…`)
  - `Font size` (`Small`, `Medium`, `Large`, `Extra large`)
  - `Minimize` / `Restore size`
  - `Copy text` / `Insert text into note`
  - `Delete sticky note`
- **Command Palette (`Ctrl/Cmd + P`):**
  - `StickyTop Notes: Add sticky note to current note`
  - `StickyTop Notes: Toggle sticky notes visibility in current note`
  - `StickyTop Notes: Delete all sticky notes in current note`

---

## Settings

- **Default sticky color**: Preset pastel color or `Custom color` for newly created stickies.
- **Default custom color**: Visual palette + synced HEX/RGB input used when **Default sticky color** is set to `Custom color`.
- **Default font size**: Initial font size (`12px – 21px`).
- **Default width / height (px)**: Initial dimensions (`180–440 × 140–420`).
- **Only delete via menu or confirmation**: Require clicking `×` twice for non-empty stickies.
- **Spellcheck in sticky notes**: Off by default; enable to show spellcheck underlines and use right-click suggestions.

---

## Installation

### From Obsidian Community Plugins
1. Open **Settings → Community plugins → Browse**.
2. Search for **StickyTop Notes**.
3. Install and enable the plugin.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/TheoCerveraLede/obsidian-stickytop-notes/releases/latest).
2. Place them inside `<YourVault>/.obsidian/plugins/stickytop-notes/`.
3. Reload Obsidian and enable **StickyTop Notes** in **Settings → Community plugins**.

## Building from Source

```bash
npm install
npm test
npm run build
```

## Author & License

Created by [TheoCerveraLede](https://github.com/TheoCerveraLede) — also check out the Linux/KDE Plasma desktop original [StickyTop](https://github.com/TheoCerveraLede/StickyTop).

MIT © [TheoCerveraLede](https://github.com/TheoCerveraLede)
