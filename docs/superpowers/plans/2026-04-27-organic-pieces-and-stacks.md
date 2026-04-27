# Organic Pieces and Stacks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace generic icon cards with ingredient-shaped pieces and diversify stacked board layouts.

**Architecture:** `levels.js` owns ingredient metadata and pile template generation. `game.js` turns metadata into CSS classes. `game.wxml` and `game.wxss` render reusable piece bodies on the board and in the tray.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, Node.js validation script.

---

### Task 1: Validation

**Files:**
- Modify: `scripts/validate-levels.js`

- [ ] Assert every ingredient type has a `shapeClass`.
- [ ] Assert levels 2+ use multiple `layoutPattern` values.
- [ ] Assert stacked levels include staggered odd coordinates.
- [ ] Run `node scripts/validate-levels.js` and confirm it fails before implementation.

### Task 2: Data and Layout Generation

**Files:**
- Modify: `miniprogram/utils/levels.js`

- [ ] Add `shapeClass` values to ingredient metadata.
- [ ] Add named pile templates.
- [ ] Generate level 2+ positions from rotating templates.
- [ ] Preserve `markBlockedIngredients`.

### Task 3: Rendering

**Files:**
- Modify: `miniprogram/pages/game/game.js`
- Modify: `miniprogram/pages/game/game.wxml`
- Modify: `miniprogram/pages/game/game.wxss`

- [ ] Add `shapeClass` and `pieceClass` to board and tray items.
- [ ] Render ingredients as CSS object bodies instead of icon-in-card tiles.
- [ ] Render tray pieces with the same visual language.

### Task 4: Verification

**Files:**
- Read: changed files

- [ ] Run `node scripts/validate-levels.js`.
- [ ] Run `node --check miniprogram/utils/levels.js`.
- [ ] Run `node --check miniprogram/pages/game/game.js`.
