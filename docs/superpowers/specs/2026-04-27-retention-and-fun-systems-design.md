# Retention and Fun Systems Design

## Goal

Increase play time and moment-to-moment satisfaction without destabilizing the level difficulty curve.

## Scope

This pass adds three lightweight systems:

- Combo feedback during play.
- Star rating after a win.
- Daily challenge entry from the home page.

It also adds level metadata so difficulty can be validated instead of tuned only by feel.

## Gameplay Additions

### Combo Feedback

Each automatic match in the same resolution chain increases combo count. Higher combos grant extra gold and display a short combo banner. The best combo is stored for the final result.

### Star Rating

Winning grants 1 to 3 stars based on remaining tray pressure, prop usage, and best combo. This gives players a replay goal without blocking progression.

### Daily Challenge

The home page gets a daily challenge entry. It reuses the game page with `mode=daily` and maps the current date to a deterministic higher-level challenge.

## Difficulty Control

Each level exposes:

- `levelType`: tutorial,爽关,思考关,压力关,奖励关,每日挑战.
- `difficultyScore`: a compact number based on target count, type count, layer count, and piece count.

Validation checks that the early curve rises with breathing room rather than spiking unpredictably.
