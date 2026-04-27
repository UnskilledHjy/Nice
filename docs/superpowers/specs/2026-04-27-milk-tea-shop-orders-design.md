# Milk Tea Shop Orders Design

## Goal

Replace the abstract "complete N matches" target with a milk tea shop loop: customers enter the shop, request specific drinks, and the player completes orders by matching the required ingredients before time runs out.

## Core Loop

1. A level starts with a customer queue and a countdown.
2. The active customer shows a drink name and required ingredients.
3. Matching three identical pieces contributes one progress unit to that ingredient requirement.
4. When every requirement is met, the customer is served and the next customer becomes active.
5. Serving all customers before the countdown ends wins the level.
6. Filling the tray without a match, or running out of time, fails the level.

## Recipe Model

Recipes are data-driven. A drink has a name and requirements:

```js
{
  id: 'pearl_milk_tea_half_sugar_ice',
  name: '珍珠奶茶 加冰 半糖',
  requirements: [
    { type: 'tea', count: 1 },
    { type: 'milk', count: 1 },
    { type: 'pearl', count: 2 },
    { type: 'ice', count: 1 },
    { type: 'sugar', count: 2 }
  ]
}
```

`count` means the number of completed three-match groups required.

## Difficulty

Early levels use one simple customer and generous time. Later levels add more customers, more recipe components, more sugar/ice variants, more ingredient types, and tighter timers. This keeps the difficulty curve tied to visible customer orders rather than only piece count.

## Future Progress Notes

This spec intentionally leaves room for later updates:

- Customer patience and reactions.
- Drink-making animation after each completed order.
- Recipe collection book.
- Special customer events and tips.
- Better shop decoration progression.
