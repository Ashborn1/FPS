# BREAKPOINT

A browser-based Babylon.js tactical FPS with keyboard/mouse and customizable touch controls.

## Run

Use Node.js 22.18+ (or a newer supported Node.js release).

```sh
npm ci
npm run dev
```

The dev server listens on `0.0.0.0:5173`. The Arena preview hostname is allowed.

## Controls

- **PC:** WASD / arrows to move, Space to jump, Shift to sprint, R to reload. Hold **Ctrl** to crouch, or press **C** to toggle crouch.
- **Touch:** drag on the left to move, drag on the right to look; use Fire, Jump, Crouch, and Reload buttons. Crouch is a toggle; the highlighted button and stance indicator show when it is active. Their positions and sizes can be changed in Settings.
- Crouch smoothly lowers the viewpoint, moves at 46% walking speed (even while holding sprint), and reduces grounded weapon spread. It works with jumping and resets when returning home or starting a new buy phase.
- Jump works during both buy and live phases. One press/tap gives one jump; land before jumping again. Menus block gameplay input.
- **B:** open/close the buy menu between rounds. Escape closes it too.
- **Buy menu:** weapons are grouped into horizontal category columns. Select a card to buy and equip; purchases replace the weapon in the matching slot. Owned weapons are not charged again. Hover/focus a card for stats. Ready Up starts the round.
- Landscape is recommended on phones. Portrait stays usable with a horizontally swipeable buy board; no fullscreen/orientation-lock permission is required. The header and footer remain available while the board scrolls.

## Visual updates

- All 19 firearms have individual proportions, finishes, attachments, and buy-menu silhouettes. Round barrels, optics, shell carriers, drum magazines, gloved hands, weapon sway, reload poses, and muzzle flashes add view-model detail.
- Characters have armored helmets, straps, pouches, radios, knee pads, holsters, and held rifles. They face the player correctly and have simple walk/idle motion and firing flashes. Helmet hits retain headshot damage.
- Foundry has spinning fans and smokestacks; Dustline has mesa silhouettes and awnings; Relay has rotating radar arrays and antenna masts. All maps have local procedural surface textures, sky gradients, fog, signage, inset lights, detailed cover, drainage, loading doors, barrels, cases, and drifting motes.
- Hit markers, pooled sparks, and a bounded set of wall impact marks add combat feedback. Scenery is decorative and does not introduce new collision/bullet blockers.
- Static scenery and rigid weapon/character details are batched by material. Textures are small, generated locally, and disposed on map switches. Effects use fixed-size pools; no external art downloads, dynamic shadow maps, or per-prop lights are required. High-DPI rendering is capped; physical device performance still needs validation.

## Checks

```sh
npm test                    # Jump, crouch, reset, and weapon-profile regression tests
npm run build               # TypeScript + production build
npx playwright install chromium
npm run test:e2e            # Desktop and touch-emulated browser checks
```

For an existing Chromium install, set `CHROMIUM_PATH=/path/to/chromium` when running the browser tests. Browser checks cover purchases, credit/slot updates, menu input isolation, keyboard jumping, touch jumping, and desktop/portrait/landscape layouts, crouch input and speed, touch-layout migration, multi-touch firing, animated scenery/characters, impacts, and resource cleanup. Touch emulation is not a substitute for testing on physical Android and iOS devices.

Babylon.js currently produces a large-bundle advisory during the build; bundling/performance optimization is a separate task.
