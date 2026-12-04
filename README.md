# Backcraft

A vector editor for playing-card backs: layers with symmetry (4 corners, 180°, radial), pattern fills, masks,
shape combining, a motif library, and print export (CMYK PDF, SVG, PNG).

## Run it

Needs Node 18 or later.

```sh
npm install
npm run dev       # http://localhost:1420 with live reload
npm run build     # static build in dist/ (any static server can host it)
npm run preview   # serves dist/
```

The fonts load from Google Fonts and fall back to system fonts offline. paper.js (used by Unir / Restar / Intersecar) is bundled and loads on first use.

Outside Claude, exports and "Guardar" use the browser's normal download.

## Desktop app (Tauri)

The same app in a native window, built with [Tauri 2](https://tauri.app). Needs Rust (`rustup`) and the
platform prerequisites (macOS: Xcode Command Line Tools, `xcode-select --install`; Windows: MSVC build tools and WebView2;
Linux: webkit2gtk-4.1, see https://tauri.app/start/prerequisites/).

```sh
npm run desktop:dev     # opens the app with live reload
npm run desktop:build   # release bundle in src-tauri/target/release/bundle/ (.app and .dmg on macOS)
```

What the desktop version adds:

- native open and save dialogs; **Guardar** writes back to the open file, **Guardar como…** is in the File menu;
- a native menu bar (File, Edit, View), in the interface language;
- agent API keys stored in the system keychain instead of localStorage;
- agent requests go out from Rust, so local model servers need no CORS setup.

Builds are unsigned: on macOS open the app the first time with right-click > Open (signing and notarization need an Apple Developer ID).

## Bring your current design over

Autosave lives in the browser's localStorage, per origin, so a local copy starts with the example.
In the hosted version press **Guardar** (downloads `backcraft-proyecto.json`), then **Abrir** it in the local copy.

## Layout

- `index.html`: the markup (menus, panels, dialogs) and a small inline script that applies the saved theme before first paint.
- `src/main.js`: entry point. Imports every module in order, then starts the editor.
- `src/*.js`: ES modules, one per area (document model, symmetry and pattern plan, geometry, rendering,
  inspector, actions, canvas tools, export, i18n, agent...).
- `src/styles/`: the CSS, in cascade order (`overrides.css` is the polish layer and wins).
- `src/data/`: the motif library and the three generated templates, as JSON.
- `generators/`: Node scripts that draw the generated content by code.
  - `motifs.js`: the motif library (also writes `sheet.svg`, a contact sheet).
  - `barroco.js`, `arcano.js`, `laceria.js`: the three dense templates. `kit.js` holds their shared helpers.
- `build.sh`: runs the generators and copies their JSON into `src/data/`.
- `src-tauri/`: the desktop app (Rust): file dialogs and file I/O, keychain, window and permissions (`tauri.conf.json`, `capabilities/`).
- `app-icon.svg`: source of the app icons (`npx tauri icon app-icon.svg -o src-tauri/icons`).

The other templates (Trama y medallón, Filigrana, Jardín, Greca, Cielo) are plain functions in `src/document.js`.
