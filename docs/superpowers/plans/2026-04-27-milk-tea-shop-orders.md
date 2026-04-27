# Milk Tea Shop Orders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert level targets into customer milk tea orders with countdown-based completion.

**Architecture:** Recipe and customer generation live in `levels.js`; game flow consumes match groups into the current order; WXML/WXSS display customer order state.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, Node.js validation script.

---

### Task 1: Validation

**Files:**
- Modify: `scripts/validate-levels.js`

- [ ] Assert each level has `customers`, `timeLimit`, and order requirements.
- [ ] Assert generated ingredient triples can satisfy all order requirements.
- [ ] Assert sugar exists as a matchable ingredient.

### Task 2: Level Data

**Files:**
- Modify: `miniprogram/utils/levels.js`

- [ ] Add sugar ingredient metadata.
- [ ] Add recipe definitions.
- [ ] Generate customer queues per level.
- [ ] Generate enough ingredient triples for all order requirements.

### Task 3: Game Flow

**Files:**
- Modify: `miniprogram/pages/game/game.js`

- [ ] Track current customer, order progress, served count, countdown, combo, and prop usage.
- [ ] Apply each match group to the active customer requirement.
- [ ] Win only after all customers are served.
- [ ] Fail when countdown reaches zero.

### Task 4: UI

**Files:**
- Modify: `miniprogram/pages/game/game.wxml`
- Modify: `miniprogram/pages/game/game.wxss`

- [ ] Replace target text with active customer order display.
- [ ] Show countdown and served customer progress.
- [ ] Show per-ingredient requirement progress.

### Task 5: Verification

- [ ] Run `node scripts/validate-levels.js`.
- [ ] Run `node --check miniprogram/utils/levels.js`.
- [ ] Run `node --check miniprogram/pages/game/game.js`.
