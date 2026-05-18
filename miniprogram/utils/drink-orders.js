const INGREDIENT_IMAGE_BASE = '/assets/ingredients'
const DRINK_IMAGE_BASE = '/assets/drinks'
const CUSTOMER_IMAGE_BASE = '/assets/customers'

const DRINK_INGREDIENTS = [
  { type: 'tea', label: '茶底', icon: '茶', image: `${INGREDIENT_IMAGE_BASE}/tea.png` },
  { type: 'milk', label: '牛奶', icon: '奶', image: `${INGREDIENT_IMAGE_BASE}/milk.png` },
  { type: 'ice', label: '冰块', icon: '冰', image: `${INGREDIENT_IMAGE_BASE}/ice.png` },
  { type: 'pearl', label: '珍珠', icon: '珍', image: `${INGREDIENT_IMAGE_BASE}/pearl.png` },
  { type: 'fruit', label: '水果', icon: '果', image: `${INGREDIENT_IMAGE_BASE}/fruit.png` },
  { type: 'cream', label: '奶盖', icon: '盖', image: `${INGREDIENT_IMAGE_BASE}/cream.png` },
  { type: 'syrup', label: '糖浆', icon: '糖', image: `${INGREDIENT_IMAGE_BASE}/syrup.png` }
]

const DRINK_INGREDIENT_META = DRINK_INGREDIENTS.reduce((result, ingredient) => {
  result[ingredient.type] = ingredient
  return result
}, {})

const DRINK_RECIPE_LIST = [
  {
    id: 'plain_milk_tea',
    name: '原味奶茶',
    drinkImage: `${DRINK_IMAGE_BASE}/plain_milk_tea.png`,
    ingredients: ['tea', 'milk'],
    rewardGold: 55,
    unlockAtLevel: 1,
    patienceLimit: 44
  },
  {
    id: 'pearl_milk_tea',
    name: '珍珠奶茶',
    drinkImage: `${DRINK_IMAGE_BASE}/pearl_milk_tea.png`,
    ingredients: ['tea', 'milk', 'pearl'],
    rewardGold: 80,
    unlockAtLevel: 1,
    patienceLimit: 50
  },
  {
    id: 'iced_milk_tea',
    name: '冰奶茶',
    drinkImage: `${DRINK_IMAGE_BASE}/iced_milk_tea.png`,
    ingredients: ['tea', 'milk', 'ice'],
    rewardGold: 75,
    unlockAtLevel: 1,
    patienceLimit: 48
  },
  {
    id: 'fruit_tea',
    name: '水果茶',
    drinkImage: `${DRINK_IMAGE_BASE}/fruit_tea.png`,
    ingredients: ['tea', 'fruit', 'syrup'],
    rewardGold: 95,
    unlockAtLevel: 2,
    patienceLimit: 52
  },
  {
    id: 'milk_cap_tea',
    name: '奶盖茶',
    drinkImage: `${DRINK_IMAGE_BASE}/milk_cap_tea.png`,
    ingredients: ['tea', 'cream'],
    rewardGold: 90,
    unlockAtLevel: 3,
    patienceLimit: 46
  },
  {
    id: 'brown_sugar_pearl_milk',
    name: '黑糖珍珠奶',
    drinkImage: `${DRINK_IMAGE_BASE}/brown_sugar_pearl_milk.png`,
    ingredients: ['milk', 'pearl', 'syrup'],
    rewardGold: 110,
    unlockAtLevel: 4,
    patienceLimit: 56
  },
  {
    id: 'cream_fruit_tea',
    name: '奶盖水果茶',
    drinkImage: `${DRINK_IMAGE_BASE}/cream_fruit_tea.png`,
    ingredients: ['tea', 'fruit', 'cream', 'syrup'],
    rewardGold: 135,
    unlockAtLevel: 6,
    patienceLimit: 62
  },
  {
    id: 'iced_fruit_pearl_tea',
    name: '冰水果珍珠茶',
    drinkImage: `${DRINK_IMAGE_BASE}/iced_fruit_pearl_tea.png`,
    ingredients: ['tea', 'ice', 'fruit', 'pearl'],
    rewardGold: 145,
    unlockAtLevel: 8,
    patienceLimit: 64
  }
]

const DRINK_RECIPE_CONFIG = DRINK_RECIPE_LIST.reduce((result, recipe) => {
  result[recipe.id] = recipe
  return result
}, {})

const CUSTOMER_PROFILES = [
  { name: '小柚', avatar: '😊', image: `${CUSTOMER_IMAGE_BASE}/cheerful_girl.png` },
  { name: '阿宁', avatar: '😎', image: `${CUSTOMER_IMAGE_BASE}/fashionable_customer.png` },
  { name: '小朵', avatar: '🙂', image: `${CUSTOMER_IMAGE_BASE}/friendly_student.png` },
  { name: '可可', avatar: '💼', image: `${CUSTOMER_IMAGE_BASE}/office_worker.png` },
  { name: '桃桃', avatar: '😌', image: `${CUSTOMER_IMAGE_BASE}/patient_smiling_customer.png` },
  { name: '小满', avatar: '😴', image: `${CUSTOMER_IMAGE_BASE}/sleepy_customer.png` }
]

function getUnlockedDrinkRecipes(level) {
  const safeLevel = Math.max(1, Number(level || 1))
  const recipes = DRINK_RECIPE_LIST.filter(recipe => recipe.unlockAtLevel <= safeLevel)
  return recipes.length ? recipes : [DRINK_RECIPE_CONFIG.pearl_milk_tea]
}

function createIngredientCounter(types) {
  return (types || []).reduce((result, type) => {
    result[type] = (result[type] || 0) + 1
    return result
  }, {})
}

function getCounterKey(types) {
  const counter = createIngredientCounter(types)
  return Object.keys(counter)
    .sort()
    .map(type => `${type}:${counter[type]}`)
    .join('|')
}

function isRecipeMatch(recipe, selectedTypes) {
  if (!recipe) return false
  return getCounterKey(recipe.ingredients) === getCounterKey(selectedTypes)
}

function canMakeRecipeWithStock(recipe, stock) {
  if (!recipe) return false
  const counter = createIngredientCounter(recipe.ingredients)
  return Object.keys(counter).every(type => Number(stock && stock[type] || 0) >= counter[type])
}

function getRecipeRequirementItems(recipe) {
  const counter = createIngredientCounter(recipe ? recipe.ingredients : [])
  return Object.keys(counter).map(type => ({
    type,
    count: counter[type],
    label: DRINK_INGREDIENT_META[type] ? DRINK_INGREDIENT_META[type].label : type,
    icon: DRINK_INGREDIENT_META[type] ? DRINK_INGREDIENT_META[type].icon : '',
    image: DRINK_INGREDIENT_META[type] ? DRINK_INGREDIENT_META[type].image : ''
  }))
}

function pickCustomerProfile(orderIndex) {
  const randomOffset = Math.floor(Math.random() * CUSTOMER_PROFILES.length)
  return CUSTOMER_PROFILES[(orderIndex + randomOffset) % CUSTOMER_PROFILES.length]
}

function createCustomerOrder(options) {
  const level = Number(options && options.level || 1)
  const orderIndex = Number(options && options.orderIndex || 0)
  const recipes = options && options.recipes && options.recipes.length
    ? options.recipes
    : getUnlockedDrinkRecipes(level)
  const hotRecipeIds = (options && options.hotRecipes || [])
    .map(recipe => recipe && recipe.id)
    .filter(Boolean)
  const hotRecipes = hotRecipeIds.length
    ? recipes.filter(recipe => hotRecipeIds.includes(recipe.id))
    : []
  const forecastPool = hotRecipes.length && Math.random() < 0.6 ? hotRecipes : recipes
  const craftableRecipes = forecastPool.filter(recipe => canMakeRecipeWithStock(recipe, options && options.stock))
  const recipePool = craftableRecipes.length && Math.random() < 0.7 ? craftableRecipes : forecastPool
  const recipe = recipePool[Math.floor(Math.random() * recipePool.length)] || recipePool[0]
  const profile = pickCustomerProfile(orderIndex)

  return {
    id: `customer_${Date.now()}_${orderIndex}`,
    name: profile.name,
    avatar: profile.avatar,
    customerImage: profile.image,
    recipeId: recipe.id,
    recipe,
    drinkName: recipe.name,
    drinkImage: recipe.drinkImage,
    basePrice: recipe.rewardGold,
    patienceLimit: recipe.patienceLimit,
    patienceLeft: recipe.patienceLimit,
    errorCount: 0,
    maxMistakes: 2,
    requirementItems: getRecipeRequirementItems(recipe)
  }
}

function getAvailableDrinkIngredients() {
  return DRINK_INGREDIENTS.map(item => ({ ...item }))
}

module.exports = {
  DRINK_INGREDIENTS,
  DRINK_INGREDIENT_META,
  DRINK_RECIPE_LIST,
  DRINK_RECIPE_CONFIG,
  CUSTOMER_PROFILES,
  getUnlockedDrinkRecipes,
  getAvailableDrinkIngredients,
  getRecipeRequirementItems,
  isRecipeMatch,
  canMakeRecipeWithStock,
  createCustomerOrder
}
