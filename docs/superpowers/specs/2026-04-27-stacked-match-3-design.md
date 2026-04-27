# Stacked Match 3 Design

## Goal

Turn the current single-layer match-3 board into a Sheep-a-Sheep style stacked board: level 1 remains a gentle tutorial, and level 2 onward introduces true overlap blocking and a sharper difficulty jump.

## Gameplay

- The tray stays at 7 slots.
- Clicking a visible ingredient moves it into the tray.
- Three matching tray items are consumed automatically.
- The player wins after completing the level target count.
- The player loses when the tray is full and no tray match can be made.

## Level Shape

- Level 1 uses a simple single-layer layout so the first match is obvious.
- Level 2 starts stacked play with two layers and enough pieces to create pressure.
- Later levels increase piece count, type count, target count, and layer count.

## Blocking Rule

Each ingredient has board coordinates: `row`, `col`, `layer`, `width`, and `height`.

An ingredient is blocked when another non-removed ingredient on a higher layer overlaps its rectangle. Blocked ingredients are rendered dimmed and cannot be clicked.

After any ingredient is removed, the board recalculates blocking for every remaining ingredient.

## Implementation Notes

- `miniprogram/utils/levels.js` owns level generation and pure overlap/blocking helpers.
- `miniprogram/pages/game/game.js` applies blocking during initialization and after moves.
- `miniprogram/pages/game/game.wxml` renders ingredients with inline position and z-index styles.
- `miniprogram/pages/game/game.wxss` switches the board from flex layout to absolute-positioned stack tiles.
- `scripts/validate-levels.js` verifies match availability and stacked-level invariants.

## Scope

This change does not add new pages, new dependencies, or a full solvability engine. The level generator guarantees enough total triples exist, while the blocking layout provides the intended difficulty jump.
