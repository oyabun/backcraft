# Backcraft

A vector editor for playing-card backs: layers with symmetry (4 corners, 180°, radial), pattern fills, masks,
shape combining, a motif library, and print export (CMYK PDF, SVG, PNG).

## Run it

Open `index.html` in a browser. No build step, no dependencies to install.
If you prefer a local server: `python3 -m http.server` in this folder, then open http://localhost:8000.

Two things load from the network and degrade gracefully offline:

- the fonts (Google Fonts) fall back to system fonts;
- Unir / Restar / Intersecar load paper.js 0.12.17 from jsDelivr on first use and show a message if they can't.

Outside Claude, exports and "Guardar" use the browser's normal download.

## Bring your current design over

Autosave lives in the browser's localStorage, per origin, so a local copy starts with the example.
In the hosted version press **Guardar** (downloads `backcraft-proyecto.json`), then **Abrir** it in the local copy.

## Layout

- `index.html`: the whole app: CSS, markup and one script. The script is organised in commented sections
  (matrices, document, symmetry and pattern plan, geometry, rendering, inspector, canvas input, export).
- `generators/`: Node scripts that draw the generated content by code.
  - `motifs.js`: the motif library (also writes `sheet.svg`, a contact sheet).
  - `barroco.js`, `arcano.js`, `laceria.js`: the three dense templates. `kit.js` holds their shared helpers.
- `tools/embed.js`: writes the generators' JSON into the `LIB` and `TPL_*` constants of `index.html`.
- `build.sh`: runs the generators and then `embed.js`. Needs Node 18 or later.

The other templates (Trama y medallón, Filigrana, Jardín, Greca, Cielo) are plain functions inside `index.html`.
