# Stacked Match 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add stacked, overlap-blocked match-3 levels from level 2 onward while keeping level 1 as a tutorial.

**Architecture:** Level generation and blocking math live in `miniprogram/utils/levels.js`. The game page renders absolute-positioned board tiles and recalculates blocked state after every move.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, Node.js validation script.

---

### Task 1: Add Stacked-Level Validation

**Files:**
- Modify: `scripts/validate-levels.js`

- [ ] Extend validation to assert level 1 is single-layer, level 2+ has multiple layers, level 2+ includes initially blocked pieces, and every ingredient has position fields.
- [ ] Run `node scripts/validate-levels.js`.
- [ ] Expected before implementation: assertion failure because current levels have no stacked coordinates.

### Task 2: Generate Positioned Levels

**Files:**
- Modify: `miniprogram/utils/levels.js`

- [ ] Add helpers for positioned ingredient objects.
- [ ] Keep level 1 as a 3-column single-layer tutorial board.
- [ ] Generate level 2+ with rows, columns, layers, and overlapping higher-layer tiles.
- [ ] Export a pure `markBlockedIngredients` helper.
- [ ] Run `node scripts/validate-levels.js`.
- [ ] Expected after implementation: validation passes.

### Task 3: Recalculate Blocking In Game Flow

**Files:**
- Modify: `miniprogram/pages/game/game.js`

- [ ] Import `markBlockedIngredients`.
- [ ] Apply blocked state after metadata is attached on load.
- [ ] After an ingredient is removed, recalculate blocked state before pushing to tray.
- [ ] Update hint logic to prefer visible matching ingredients when possible.

### Task 4: Render Stacked Board

**Files:**
- Modify: `miniprogram/pages/game/game.wxml`
- Modify: `miniprogram/pages/game/game.wxss`

- [ ] Render each tile with inline `left`, `top`, and `z-index`.
- [ ] Change board row layout to absolute positioning.
- [ ] Add visual depth for different layers.
- [ ] Keep blocked and hidden tile styling clear.

### Task 5: Final Verification

**Files:**
- Read: `scripts/validate-levels.js`
- Read: changed game files

- [ ] Run `node scripts/validate-levels.js`.
- [ ] Inspect modified files for accidental syntax issues and mismatched property names.
- [ ] Report any unavailable verification separately.
