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

- **PC:** WASD / arrows to move, Space to jump, Shift to sprint, R to reload.
- **Touch:** drag on the left to move, drag on the right to look; use Fire, Jump, and Reload buttons. Their positions and sizes can be changed in Settings.
- Jump works during both buy and live phases. One press/tap gives one jump; land before jumping again. Menus block gameplay input.
- **B:** open/close the buy menu between rounds. Escape closes it too.
- **Buy menu:** weapons are grouped into horizontal category columns. Select a card to buy and equip; purchases replace the weapon in the matching slot. Owned weapons are not charged again. Hover/focus a card for stats. Ready Up starts the round.
- Landscape is recommended on phones. Portrait stays usable with a horizontally swipeable buy board; no fullscreen/orientation-lock permission is required. The header and footer remain available while the board scrolls.

## Checks

```sh
npm test                    # Jump physics and reset regression tests
npm run build               # TypeScript + production build
npx playwright install chromium
npm run test:e2e            # Desktop and touch-emulated browser checks
```

For an existing Chromium install, set `CHROMIUM_PATH=/path/to/chromium` when running the browser tests. Browser checks cover purchases, credit/slot updates, menu input isolation, keyboard jumping, touch jumping, and desktop/portrait/landscape layouts. Touch emulation is not a substitute for testing on physical Android and iOS devices.

Babylon.js currently produces a large-bundle advisory during the build; bundling/performance optimization is a separate task.
