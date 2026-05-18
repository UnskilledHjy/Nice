const RECIPE_LIST = [
  {
    id: 'pearl_milk_tea',
    name: '珍珠奶茶',
    unlockAtLevel: 1,
    basePrice: 80,
    patienceLimit: 50,
    upgradeCosts: [0, 260, 1200],
    requirements: [
      { type: 'tea', count: 1 },
      { type: 'milk', count: 1 },
      { type: 'pearl', count: 1 }
    ]
  },
  {
    id: 'pudding_milk_tea',
    name: '布丁奶茶',
    unlockAtLevel: 2,
    basePrice: 100,
    patienceLimit: 60,
    upgradeCosts: [0, 360, 1500],
    requirements: [
      { type: 'tea', count: 1 },
      { type: 'milk', count: 1 },
      { type: 'pudding', count: 1 },
      { type: 'sugar', count: 1 }
    ]
  },
  {
    id: 'coconut_milk_tea_less_sugar',
    name: '椰果奶茶 少糖',
    unlockAtLevel: 4,
    basePrice: 110,
    patienceLimit: 62,
    upgradeCosts: [0, 480, 1800],
    requirements: [
      { type: 'tea', count: 1 },
      { type: 'milk', count: 1 },
      { type: 'coconut', count: 2 },
      { type: 'sugar', count: 1 }
    ]
  },
  {
    id: 'pearl_milk_tea_half_sugar_ice',
    name: '珍珠奶茶 加冰 半糖',
    unlockAtLevel: 6,
    basePrice: 130,
    patienceLimit: 70,
    upgradeCosts: [0, 620, 2200],
    requirements: [
      { type: 'tea', count: 1 },
      { type: 'milk', count: 1 },
      { type: 'pearl', count: 2 },
      { type: 'ice', count: 1 },
      { type: 'sugar', count: 2 }
    ]
  },
  {
    id: 'iced_double_topping',
    name: '双料冰奶茶',
    unlockAtLevel: 8,
    basePrice: 140,
    patienceLimit: 72,
    upgradeCosts: [0, 760, 2600],
    requirements: [
      { type: 'tea', count: 1 },
      { type: 'milk', count: 1 },
      { type: 'pearl', count: 1 },
      { type: 'pudding', count: 1 },
      { type: 'ice', count: 2 }
    ]
  }
]

const RECIPE_CONFIG = RECIPE_LIST.reduce((result, recipe) => {
  result[recipe.id] = recipe
  return result
}, {})

function createInitialRecipeState() {
  return RECIPE_LIST.reduce((result, recipe) => {
    result[recipe.id] = {
      unlocked: recipe.unlockAtLevel <= 1,
      level: recipe.unlockAtLevel <= 1 ? 1 : 0
    }
    return result
  }, {})
}

function getRecipeStateForLevel(level) {
  const safeLevel = Math.max(1, Number(level || 1))
  return RECIPE_LIST.reduce((result, recipe) => {
    result[recipe.id] = {
      unlocked: recipe.unlockAtLevel <= safeLevel,
      level: recipe.unlockAtLevel <= safeLevel ? 1 : 0
    }
    return result
  }, {})
}

function normalizeRecipeState(recipeState) {
  const fallback = createInitialRecipeState()
  const source = recipeState || fallback

  return RECIPE_LIST.reduce((result, recipe) => {
    const state = source[recipe.id] || fallback[recipe.id]
    result[recipe.id] = {
      unlocked: Boolean(state && state.unlocked),
      level: Math.max(0, Math.min(3, Number(state && state.level || 0)))
    }
    return result
  }, {})
}

function applyRecipeUpgrade(recipe, recipeLevel) {
  const safeLevel = Math.max(1, Number(recipeLevel || 1))

  return {
    ...recipe,
    recipeLevel: safeLevel,
    basePrice: Math.round(recipe.basePrice * (1 + (safeLevel - 1) * 0.2)),
    patienceLimit: recipe.patienceLimit + (safeLevel - 1) * 2
  }
}

function getAvailableRecipes(recipeState, level) {
  const state = recipeState ? normalizeRecipeState(recipeState) : getRecipeStateForLevel(level)
  const recipes = RECIPE_LIST
    .filter(recipe => state[recipe.id] && state[recipe.id].unlocked)
    .map(recipe => applyRecipeUpgrade(recipe, state[recipe.id].level || 1))

  if (recipes.length) return recipes
  return [applyRecipeUpgrade(RECIPE_CONFIG.pearl_milk_tea, 1)]
}

function unlockRecipesForLevel(recipeState, level) {
  const nextState = normalizeRecipeState(recipeState)
  const unlocked = []

  RECIPE_LIST.forEach(recipe => {
    if (recipe.unlockAtLevel <= level && !nextState[recipe.id].unlocked) {
      nextState[recipe.id] = {
        unlocked: true,
        level: 1
      }
      unlocked.push(recipe)
    }
  })

  return {
    recipeState: nextState,
    unlocked
  }
}

function getRecipeUpgradeCost(recipe, recipeLevel) {
  if (!recipe || recipeLevel >= 3) return 0
  return recipe.upgradeCosts[recipeLevel] || 0
}

function createRecipeShopList(recipeState) {
  const state = normalizeRecipeState(recipeState)

  return RECIPE_LIST.map(recipe => {
    const recipeStateItem = state[recipe.id]
    const level = recipeStateItem.level || 0
    const upgraded = recipeStateItem.unlocked ? applyRecipeUpgrade(recipe, level || 1) : recipe
    return {
      ...upgraded,
      unlocked: recipeStateItem.unlocked,
      level,
      nextUpgradeCost: recipeStateItem.unlocked ? getRecipeUpgradeCost(recipe, level || 1) : 0
    }
  })
}

function upgradeRecipe(recipeState, gold, recipeId) {
  const recipe = RECIPE_CONFIG[recipeId]
  const state = normalizeRecipeState(recipeState)
  const current = state[recipeId]
  const currentGold = Number(gold || 0)

  if (!recipe || !current || !current.unlocked) {
    return { ok: false, reason: 'locked', gold: currentGold, recipeState: state }
  }

  if (current.level >= 3) {
    return { ok: false, reason: 'max_level', gold: currentGold, recipeState: state }
  }

  const cost = getRecipeUpgradeCost(recipe, current.level)
  if (currentGold < cost) {
    return { ok: false, reason: 'not_enough_gold', gold: currentGold, recipeState: state }
  }

  state[recipeId] = {
    unlocked: true,
    level: current.level + 1
  }

  return {
    ok: true,
    gold: currentGold - cost,
    recipeState: state,
    recipe: applyRecipeUpgrade(recipe, current.level + 1),
    cost
  }
}

module.exports = {
  RECIPE_LIST,
  RECIPE_CONFIG,
  createInitialRecipeState,
  getRecipeStateForLevel,
  normalizeRecipeState,
  getAvailableRecipes,
  unlockRecipesForLevel,
  createRecipeShopList,
  upgradeRecipe
}
