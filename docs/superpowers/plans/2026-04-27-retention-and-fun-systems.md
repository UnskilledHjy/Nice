# Retention and Fun Systems Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add combo feedback, star ratings, daily challenge, and difficulty metadata.

**Architecture:** Pure scoring and daily challenge helpers live in `levels.js` and are validated by Node scripts. Page files consume those helpers for UI and navigation.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, Node.js validation script.

---

### Task 1: Validation

**Files:**
- Modify: `scripts/validate-levels.js`

- [ ] Assert levels expose `levelType` and `difficultyScore`.
- [ ] Assert early difficulty does not spike by more than a fixed amount between adjacent levels.
- [ ] Assert `calculateStarRating` returns 3, 2, and 1 stars for representative win states.
- [ ] Assert `createDailyChallengeData` returns daily mode metadata and stable level data.

### Task 2: Pure Helpers

**Files:**
- Modify: `miniprogram/utils/levels.js`

- [ ] Add `calculateStarRating`.
- [ ] Add `createDailyChallengeData`.
- [ ] Add `levelType` and `difficultyScore` to all level data.

### Task 3: Game Integration

**Files:**
- Modify: `miniprogram/pages/game/game.js`
- Modify: `miniprogram/pages/game/game.wxml`
- Modify: `miniprogram/pages/game/game.wxss`

- [ ] Track combo count, best combo, and prop usage.
- [ ] Increase reward for chained matches.
- [ ] Show a combo banner.
- [ ] Pass stars and best combo to the result page.

### Task 4: Home and Result Integration

**Files:**
- Modify: `miniprogram/pages/home/home.js`
- Modify: `miniprogram/pages/home/home.wxml`
- Modify: `miniprogram/pages/result/result.js`
- Modify: `miniprogram/pages/result/result.wxml`

- [ ] Add daily challenge entry.
- [ ] Read and display star rating and best combo on result.

### Task 5: Verification

- [ ] Run `node scripts/validate-levels.js`.
- [ ] Run `node --check miniprogram/utils/levels.js`.
- [ ] Run `node --check miniprogram/pages/game/game.js`.
- [ ] Run `node --check miniprogram/pages/home/home.js`.
- [ ] Run `node --check miniprogram/pages/result/result.js`.
