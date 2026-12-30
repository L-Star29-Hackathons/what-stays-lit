# What Stays Lit

Open **dist/index.html** directly in a browser. The compiled page includes its scripts, illustrations, fonts and styles. It works offline. Keep the license notices in **dist/credits** with the build.

**Try a hard Tuesday**, then press **Connect both** or tap the orange wire. In **Try the lesson**, wait for two matching readings. The two counted steps become one. **Adjust day** changes the available time, equipment or protected photo plan. **Inspect routes** explains the choices, lets you pin a selected action first, and gives access to the sample lesson even when the laptop is unavailable. Pins are preferences and never change which actions fit. Reset or refresh returns to the original 65-minute view.

## Personal edits

Start in [src/content.ts](src/content.ts). Review the three hopes, the first-name signature, the pictured family, the time estimates, the cues and the voice before sharing. These are proposed hopes. The people are fictional and the signal is synthetic. Please give ChatGPT specific feedback about what does or doesn’t feel true, then review the resulting changes. No owner feedback round has been recorded.

- `scenes`, `story`, `actions` and `lesson` hold the personal text, goals, estimates and examples. Keep IDs stable. If the story changes, also update the static metadata and no-script text in `index.html`.
- `src/robot.svg`, `mentor.svg` and `family.svg` are the original drawings. Use trusted self-contained SVG only. Recheck phone crops and wallpaper line lengths after edits.
- `src/planner.ts` contains the opening and Tuesday budgets, comparison and optimizer. `geometry.ts` defines both layouts. `board.ts` renders the two faces. `trace.ts` processes readings. `notebook.ts` and `wallpaper.ts` implement the two exercises. `main.ts` handles interaction and cancellation.

## Develop locally

Tested using Node 24 and pnpm 11. From the project folder run the following commands as needed.

```sh
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm test
pnpm run test:browser
pnpm run preview
```

Run the build before browser tests. They use installed Chrome by default. For WebKit run `pnpm exec playwright install webkit` and set `TEST_WEBKIT=1` in the test environment. The fixture serves the production build on loopback under `/WhatStaysLit/` and also opens it directly from disk. Test captures and sample downloads go to ignored `.test-artifacts/`.

For authorized hosting later, serve the contents of `dist/` at a static path with `index.html` as the default file. The site requires JavaScript. No server API, credentials, analytics, external downloads or storage are needed. For manual source transfer omit `node_modules`, `dist`, QA captures, caches and local environment files. Keep the lockfile, local fonts, licenses and tests.

## Checks on December 29, 2026

- The optimizer enumerates all 64 subsets. An independent goal-mask table matched all 152 settings with and without J. The tests check protected time, cost, coverage, ties and monotonicity. Both examples and all 256 eight-bit sequences matched the independent filter rule.
- The 20-minute example with the lab closed uses C and J. Separate actions require 25 minutes for equal coverage. Removing the laptop gives C and D in 15 minutes and leaves mentoring unlit. The estimates describe a hypothetical day.
- Playwright exercised Chrome and WebKit on Windows. Screens included 1440 × 900, 1280 × 720, 390 × 844 and 360 × 800, plus 320 px, tablet sizes and a 640 × 360 layout at 2× device scale to model 200% zoom. Verified reduced motion, keyboard access, quick changes, reset during a turn or save, pinning and refresh. All mirrored contacts matched exactly in geometry. Rendered lamp centers differed by less than 0.25 CSS px.
- Chrome transferred about 157 kB on loopback. In one run of 60 immediate repair clicks the median synchronous handler time was 1.9 ms and the maximum was 3.2 ms, excluding painting and the intentional flip. Automated cold navigation through the filtered lesson took 5.2 s on desktop and 2.5 s at phone width. These measurements are local automation results. No human usability study or physical iPhone test was performed.
- Inspected decoded 1080 × 1920 PNGs, including rest and shared plans, and the standalone SVG fallback. Chrome axe checks reported no violations in the tested states. Neither browser made external requests or reported app errors. Automated accessibility checks cannot guarantee full screen-reader compatibility.

## Implementation log

1. Built the six-action planner, keyed board geometry and three drawings.
2. Added mirrored repair, adjustable constraints, the editable signal and portrait export.
3. Moved wires away from labels, fixed WebKit showing reversed text on the front, enlarged checkbox targets and corrected the flip button’s accessible name.
4. Embedded assets for direct offline use, added a favorite action and numbered the readings on small screens.
5. Removed 3D layers in reduced-motion mode after an immediate post-repair capture caught a blank frame.

The text and art are local. The bundled Fraunces, DM Sans and IBM Plex Mono files came from Fontsource and are distributed under the SIL Open Font License. Notices are in [public/credits](public/credits). The illustrative example uses the mechanical bounce principle described by [Real Digital](https://www.realdigital.org/doc/49c53dbf5b54b73f393d18a87f7c3fe0).
