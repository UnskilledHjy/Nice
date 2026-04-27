# Organic Pieces and Stacks Design

## Goal

Improve the stacked match-3 board so it feels closer to Sheep-a-Sheep: ingredients should look like their own physical objects, and stacked boards should use varied piles instead of one repeated offset grid.

## Visual Direction

- Remove the generic rectangular tile surface from board ingredients.
- Render each ingredient as its own object using CSS shape classes:
  - pearl: round bead
  - tea: cup-like tea body
  - milk: soft bottle/carton body
  - ice: translucent diamond cube
  - coconut: jelly cube
  - pudding: flan shape
- Keep enough shadow and touch feedback to make each object feel clickable.
- Tray items use the same object language in a smaller slot.

## Stack Direction

Replace the single generated row grid with multiple pile templates inspired by Sheep-a-Sheep:

- Wide base layer with staggered half-cell offsets.
- Middle layers form crossing strips, diamonds, bridges, and small islands.
- Top layers use smaller clusters that reveal lower tiles gradually.
- Different levels rotate templates so the pile shape changes across play.

## Rules

The existing overlap blocking rule remains unchanged: a higher-layer ingredient that overlaps a lower-layer ingredient blocks it. The new layouts should create more varied overlap chains without requiring a full solvability engine.

## Validation

The level validation script should check that:

- Ingredient metadata exposes a shape class for CSS rendering.
- Stacked levels use more than one layout pattern across levels 2+.
- Stacked levels include staggered coordinates, not only uniform row/column grid positions.
