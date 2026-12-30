# Mohamed Aziz Missaoui’s Engineering Portfolio

[View the portfolio](https://zer0-dayy.github.io/E-Portfolio/)

The portfolio is a static site with no runtime dependencies. GitHub Pages serves `main` from the repository root. For a local preview, run `python3 -m http.server 8000` in the repository and open `http://localhost:8000/`.

## Edit the site

| Path | Contents |
| --- | --- |
| `index.html`, `projects.html`, `cv.html` | About, project index, and CV with a PDF download |
| `projects/*.html` | Eight case studies with project media, technical notes, and source links |
| `styles.css` | Shared design, project palettes, responsive layouts, and CV print styles |
| `interactions.js`, `pcb-explorer.js` | Accessible tabs and walkthroughs, with models loaded when a visitor selects 3D View |
| `projects.js` | Field filters on the Projects page. Skills use the shared tabs in `interactions.js` |
| `daycraft.js`, `gymcraft.js` | Self-hosted app previews with in-memory sample data |
| `field-demos.js`, `timing.js` | HomeGuard motion, DropLock parcel handoff and STM32 signal diagrams |
| `filament.js`, `filament.css` | Internship photo viewer, shredding yield and thermistor input diagram |
| `verdyra.js` | Verdyra power switch, FreeRTOS charts, bench charts and energy estimates |
| `dist/*.html`, `legacy-*.js` | Redirects for the former paths and project bookmarks |
| `tools/pcb-renderer.js` | Source for the shared PCB and CAD renderer bundled in `assets/pcb-renderer.js` |

The header and footer markup are repeated so each page works independently. Keep their links consistent. Use globally unique IDs across the HTML pages because the offline export combines their contents. In a `data-tabs` group each button's `aria-controls` identifies its panel. Keep the descriptions and images in the HTML so they are available with JavaScript disabled.

HomeGuard field media comes from the team’s project materials. The Verdyra screenshots show the [companion simulator](https://github.com/Zer0-Dayy/Verdyra/tree/3c1c3a8/Companion%20App) running with `--demo --web 8551` at 1200 × 1180 and 390 × 844. The LockX figures are excerpts from the team’s presentation. The Daycraft and Gymcraft images show local installations populated with example data. The schedule and activity previews follow [Daycraft v2.1.0](https://github.com/Zer0-Dayy/Daycraft/tree/v2.1.0). The one-session generator uses the Full body A routine and exercise catalog from [Gymcraft v1.0.6](https://github.com/Zer0-Dayy/Gymcraft/tree/5454215). The portfolio stores no visitor schedules or workout history.

When adding a case study, add its card to `projects.html` with space-separated field keys in `data-project-card`. Include links from the relevant skills and update the project navigation. Reference local stylesheets and deferred scripts from the page head. The offline builder collects shared files once and skips the legacy redirect scripts.

## Verdyra figures

The Verdyra card uses slide 7 of the keynote. The power diagram follows slides 20–21, with a rolling 12-second history of the simulated handovers. The switch simulates the [optional firmware policy](https://github.com/Zer0-Dayy/Verdyra/blob/main/Firmware/README.md#power-and-safety-policy). The first physical handover briefly reset the controller.

Slides 30 and 33 show the simplified loop and illustrative task activity. Slide 36 reserves 150 ms per second for work. The remaining 85% is a planning margin. The project has no measured CPU utilization baseline. Slide 38 shows sensor durations and the result of the 276-cycle test.

The [bench notes](https://github.com/Zer0-Dayy/Verdyra/blob/278e78a/Firmware/docs/bench-notes.md) document the startup and water tests. Slides 42–43 give the peak startup delays of 109.8 ms and 167 µs. Slides 26–27 compare the ranges of the three TDS estimates. Slide 41 models four assumed average currents for the ESP32 supply. Annual kWh equals current in mA × 5 V × 8,760 hours ÷ 1,000,000. Keep these projections separate from bench results.

## Filament recycling sources

The internship photos are from the MK3S and Shredder sets. The board detail is figure 20 of the internship report. The original jar, housing, failed print, cover and ring are figures 22, 23, 26, 27 and 28. Section 7.2 covers the MK3S assembly. Section 7.4 describes the temperature error and the Benchy printed from pellet-based filament. Section 7.7 reports a shredding yield of 92 g of usable pieces per 100 g of PLA and a separate extrusion test with 100 g of shredded PLA.

## Update the models

The PCB explorer, copper comparison, and service map use [KiCad Rev 2.0](https://github.com/Zer0-Dayy/Verdyra/tree/04319934d3b6547c298da08704d0d02fffbf8fba/PCB%20Design). The PCB’s 2D coordinates are percentages of the top-view image. The image spans 180 × 108 mm from board coordinate (58 mm, 45.25 mm) at its top left. The 3D markers reference KiCad component names or fall back to board coordinates in millimeters.

To replace the PCB model, export a GLB from KiCad 10 with the board origin at X = 0 mm and Y = 0 mm. Preserve component names and use `python3 tools/pack_board_model.py board.glb assets/pcb-model.js`. Include `--light-model board-light.glb` when a lighter software-rendering model is available.

Export the routed copper from the same board revision and origin. The viewer adds this mesh to both PCB models. The current copper asset contains the 424 front and back tracks and arcs from Rev 2.0. The board models supply the pads and components.

```bash
kicad-cli pcb export glb --no-board-body --no-components --include-tracks --user-origin 0x0mm -o pcb-copper.glb board.kicad_pcb
gzip -n -c pcb-copper.glb > assets/models/pcb-copper.glb.gz
```

For the mechanical viewers, place checkouts of the three [pinned project revisions](assets/models/SOURCES.md) in a common directory. Render with Blender 4.3 or later.

```bash
blender -b -t 2 --python-exit-code 1 --python tools/render-models.py -- /path/to/source-checkouts
```

Use the exported positions in `assets/models/markers.json` to update the 2D markers in the matching pages. Each mechanical marker's `data-model-part` matches a named node in the GLB. The enclosures open in an assembled view. Orbit, zoom, open the lid, or select a part to show its location and description. On devices without WebGL, the same picker works with the annotated image.

After changing the renderer source, bundle it with pinned Three.js and esbuild versions.

```bash
npm install --no-save three@0.180.0 esbuild@0.25.12
npx esbuild tools/pcb-renderer.js --bundle --minify --format=iife --target=es2022 --legal-comments=inline --outfile=assets/pcb-renderer.js
```

## Rebuild the offline edition

Run this after editing a page, style, script, or asset.

```bash
python3 tools/make_preview.py offline.html
```

The result includes every page, style, image, font, 3D model, and the downloadable CV PDF in one file. Open it directly in a modern browser. External project repositories and documents are linked to their original URLs.
