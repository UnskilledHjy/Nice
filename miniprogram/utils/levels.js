const {
  getAvailableRecipes
} = require('./recipes')

const TRAY_SIZE = 7

const INGREDIENT_META = {
  pearl: { icon: '\u26aa', label: '\u73cd\u73e0', shapeClass: 'piece-pearl' },
  tea: { icon: '\ud83c\udf75', label: '\u8336\u5e95', shapeClass: 'piece-tea' },
  milk: { icon: '\ud83e\udd5b', label: '\u725b\u5976', shapeClass: 'piece-milk' },
  ice: { icon: '\ud83e\uddca', label: '\u51b0\u5757', shapeClass: 'piece-ice' },
  coconut: { icon: '\ud83e\udd65', label: '\u6930\u679c', shapeClass: 'piece-coconut' },
  pudding: { icon: '\ud83c\udf6e', label: '\u5e03\u4e01', shapeClass: 'piece-pudding' },
  sugar: { icon: '\ud83c\udf6c', label: '\u7cd6\u5757', shapeClass: 'piece-sugar' }
}

const INGREDIENT_TYPES = Object.keys(INGREDIENT_META)
const PILE_PATTERNS = ['cross', 'diamond', 'islands', 'stairs']
const LEVEL_TYPES = ['\u723d\u5173', '\u601d\u8003\u5173', '\u538b\u529b\u5173', '\u5956\u52b1\u5173']
const CUSTOMER_NAMES = ['\u5c0f\u6797', '\u963f\u5b81', '\u5c0f\u8bb8', '\u963f\u742a', '\u5c0f\u7f8e', '\u8001\u5468']
const LEVEL_PACING = [
  { level: 1, levelType: '\u6559\u5b66\u5173', customerCount: 1, typeCount: 3, layerCount: 1, distractorCount: 0, timeLimit: 120, guideStep: 1 },
  { level: 2, levelType: '\u601d\u8003\u5173', customerCount: 2, typeCount: 4, layerCount: 2, distractorCount: 6, timeLimit: 150, guideStep: 1 },
  { level: 3, levelType: '\u601d\u8003\u5173', customerCount: 3, typeCount: 4, layerCount: 3, distractorCount: 12, timeLimit: 170 },
  { level: 4, levelType: '\u538b\u529b\u5173', customerCount: 3, typeCount: 5, layerCount: 3, distractorCount: 14, timeLimit: 174 },
  { level: 5, levelType: '\u5956\u52b1\u5173', customerCount: 4, typeCount: 5, layerCount: 3, distractorCount: 14, timeLimit: 178 },
  { level: 6, levelType: '\u601d\u8003\u5173', customerCount: 4, typeCount: 6, layerCount: 4, distractorCount: 15, timeLimit: 182 },
  { level: 7, levelType: '\u538b\u529b\u5173', customerCount: 4, typeCount: 6, layerCount: 4, distractorCount: 16, timeLimit: 186 },
  { level: 8, levelType: '\u5956\u52b1\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 16, timeLimit: 190 },
  { level: 9, levelType: '\u723d\u5173', customerCount: 4, typeCount: 7, layerCount: 3, distractorCount: 17, timeLimit: 178 },
  { level: 10, levelType: '\u538b\u529b\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 17, timeLimit: 192 },
  { level: 11, levelType: '\u601d\u8003\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 18, timeLimit: 194 },
  { level: 12, levelType: '\u5956\u52b1\u5173', customerCount: 4, typeCount: 7, layerCount: 4, distractorCount: 18, timeLimit: 180 },
  { level: 13, levelType: '\u538b\u529b\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 18, timeLimit: 194 },
  { level: 14, levelType: '\u601d\u8003\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 19, timeLimit: 196 },
  { level: 15, levelType: '\u723d\u5173', customerCount: 4, typeCount: 7, layerCount: 3, distractorCount: 19, timeLimit: 182 },
  { level: 16, levelType: '\u538b\u529b\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 20, timeLimit: 196 },
  { level: 17, levelType: '\u601d\u8003\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 20, timeLimit: 198 },
  { level: 18, levelType: '\u5956\u52b1\u5173', customerCount: 4, typeCount: 7, layerCount: 4, distractorCount: 20, timeLimit: 184 },
  { level: 19, levelType: '\u538b\u529b\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 21, timeLimit: 198 },
  { level: 20, levelType: '\u7efc\u5408\u5173', customerCount: 5, typeCount: 7, layerCount: 4, distractorCount: 22, timeLimit: 200 }
]

function createIngredient(type, index, position) {
  return {
    id: index + 1,
    type,
    removed: false,
    blocked: false,
    row: position.row,
    col: position.col,
    layer: position.layer,
    width: position.width || 2,
    height: position.height || 2
  }
}

function toIngredients(types, positions) {
  const layout = positions || createFlatPositions(types.length)
  return types.map((type, index) => createIngredient(type, index, layout[index]))
}

function createFlatPositions(count) {
  return Array.from({ length: count }, (_, index) => ({
    row: Math.floor(index / 3) * 2,
    col: (index % 3) * 2,
    layer: 0,
    width: 2,
    height: 2
  }))
}

function createLevelData(level, recipeState) {
  const pacing = getLevelPacing(level)

  if (Number(level) === 1) {
    const customers = createCustomersForLevel(1, recipeState)
    const ingredientTypes = ensureRequiredIngredientCounts(buildIngredientTypesForOrders(customers, 1), customers)
    const ingredients = toIngredients(ingredientTypes, createFlatPositions(ingredientTypes.length))
    return attachLevelMeta({
      level: 1,
      levelType: '\u6559\u5b66\u5173',
      target: '\u670d\u52a11\u4f4d\u987e\u5ba2',
      targetCount: customers.length,
      completedCount: 0,
      customers,
      timeLimit: pacing.timeLimit,
      ingredients,
      guideStep: pacing.guideStep
    })
  }

  if (Number(level) === 2) {
    const pacing = getLevelPacing(2)
    const layoutPattern = getPilePatternName(2)
    const customers = createCustomersForLevel(2, recipeState)
    const ingredientTypes = ensureRequiredIngredientCounts(buildIngredientTypesForOrders(customers, 2), customers)
    const ingredients = markBlockedIngredients(toIngredients(
      ingredientTypes,
      createStackedPositions(ingredientTypes.length, 2, 2)
    ))

    return attachLevelMeta({
      level: 2,
      levelType: '\u601d\u8003\u5173',
      target: `\u670d\u52a1${customers.length}\u4f4d\u987e\u5ba2`,
      targetCount: customers.length,
      completedCount: 0,
      customers,
      timeLimit: pacing.timeLimit,
      layoutPattern,
      ingredients,
      guideStep: pacing.guideStep
    })
  }

  return createProgressiveLevel(Number(level), recipeState)
}

function createProgressiveLevel(level, recipeState) {
  const safeLevel = Number.isFinite(level) && level > 0 ? Math.floor(level) : 3
  const pacing = getLevelPacing(safeLevel)
  const customers = createCustomersForLevel(safeLevel, recipeState)
  const targetCount = customers.length
  const typeCount = pacing.typeCount
  const layerCount = pacing.layerCount
  const pool = INGREDIENT_TYPES.slice(0, typeCount)
  const guaranteedMatches = buildIngredientTypesForOrders(customers, safeLevel)
  const distractorCount = pacing.distractorCount
  const distractors = Array.from({ length: distractorCount }, (_, index) => {
    return pool[(targetCount + index) % pool.length]
  })
  const arrangedTypes = ensureRequiredIngredientCounts(
    spreadTypes([...guaranteedMatches, ...distractors], safeLevel),
    customers
  )
  const layoutPattern = getPilePatternName(safeLevel)
  const ingredients = markBlockedIngredients(toIngredients(
    arrangedTypes,
    createStackedPositions(arrangedTypes.length, layerCount, safeLevel)
  ))

  return attachLevelMeta({
    level: safeLevel,
    levelType: pacing.levelType || getLevelType(safeLevel),
    target: `\u670d\u52a1${targetCount}\u4f4d\u987e\u5ba2`,
    targetCount,
    completedCount: 0,
    customers,
    timeLimit: pacing.timeLimit,
    layoutPattern,
    ingredients,
    guideStep: pacing.guideStep || 0
  })
}

function createCustomersForLevel(level, recipeState) {
  const count = getCustomerCount(level)
  const recipes = getAvailableRecipes(recipeState, level)
  return Array.from({ length: count }, (_, index) => {
    const recipe = getRecipeForLevel(level, index, recipes)
    return {
      id: `${level}-${index + 1}`,
      name: CUSTOMER_NAMES[(level + index) % CUSTOMER_NAMES.length],
      drinkName: recipe.name,
      recipeId: recipe.id,
      basePrice: recipe.basePrice,
      patienceLimit: calculateCustomerPatience(recipe, level, index),
      requirements: recipe.requirements.map(requirement => ({
        ...requirement,
        progress: 0,
        label: INGREDIENT_META[requirement.type].label,
        icon: INGREDIENT_META[requirement.type].icon,
        shapeClass: INGREDIENT_META[requirement.type].shapeClass
      }))
    }
  })
}

function calculateCustomerPatience(recipe, level, customerIndex) {
  const levelPressure = Math.max(0, Number(level || 1) - 1) * 2
  const queueGrace = Math.min(6, Number(customerIndex || 0) * 2)
  return Math.max(30, recipe.patienceLimit - levelPressure + queueGrace)
}

function getCustomerCount(level) {
  return getLevelPacing(level).customerCount
}

function getRecipeForLevel(level, customerIndex, recipes) {
  if (level <= 1) return recipes[0]
  return recipes[(level + customerIndex - 1) % recipes.length]
}

function buildIngredientTypesForOrders(customers, level) {
  const required = []
  customers.forEach(customer => {
    customer.requirements.forEach(requirement => {
      for (let index = 0; index < requirement.count * 3; index++) {
        required.push(requirement.type)
      }
    })
  })

  const pool = INGREDIENT_TYPES.slice(0, Math.min(INGREDIENT_TYPES.length, 4 + Math.floor(level / 2)))
  const minimumCount = level <= 1 ? 15 : Math.max(required.length + 6, 18 + level * 3)
  const extras = []
  while (required.length + extras.length < minimumCount) {
    extras.push(pool[(extras.length + level) % pool.length])
  }

  return spreadTypes([...required, ...extras], level)
}

function ensureRequiredIngredientCounts(types, customers) {
  const result = [...types]
  const counts = {}
  result.forEach(type => {
    counts[type] = (counts[type] || 0) + 1
  })

  const requiredPieces = {}
  customers.forEach(customer => {
    customer.requirements.forEach(requirement => {
      requiredPieces[requirement.type] = (requiredPieces[requirement.type] || 0) + requirement.count * 3
    })
  })

  Object.entries(requiredPieces).forEach(([type, requiredCount]) => {
    while ((counts[type] || 0) < requiredCount) {
      result.push(type)
      counts[type] = (counts[type] || 0) + 1
    }
  })

  return result
}

function attachLevelMeta(data) {
  return {
    ...data,
    difficultyScore: calculateDifficultyScore(data)
  }
}

function getLevelType(level) {
  return LEVEL_TYPES[(Math.max(3, level) - 3) % LEVEL_TYPES.length]
}

function getLevelPacing(level) {
  const safeLevel = Math.max(1, Math.floor(Number(level || 1)))
  const pacing = LEVEL_PACING.find(item => item.level === safeLevel)
  if (pacing) return pacing

  const extraLevel = safeLevel - LEVEL_PACING.length
  return {
    level: safeLevel,
    levelType: getLevelType(safeLevel),
    customerCount: 5,
    typeCount: INGREDIENT_TYPES.length,
    layerCount: 4,
    distractorCount: Math.min(28, 22 + Math.floor(extraLevel / 2)),
    timeLimit: Math.max(160, 200 - extraLevel),
    guideStep: 0
  }
}

function calculateDifficultyScore(data) {
  const typeCount = new Set(data.ingredients.map(item => item.type)).size
  const maxLayer = data.ingredients.reduce((max, item) => Math.max(max, item.layer), 0)
  const blockedCount = data.ingredients.filter(item => item.blocked).length
  return data.targetCount * 8 +
    typeCount * 4 +
    maxLayer * 7 +
    Math.ceil(data.ingredients.length * 0.8) +
    Math.ceil(blockedCount * 0.35)
}

function calculateStarRating(result) {
  if (!result || result.status === 'fail') return 0

  const trayCount = Number(result.trayCount || 0)
  const propUsedCount = Number(result.propUsedCount || 0)
  const bestCombo = Number(result.bestCombo || 0)

  if (trayCount <= 2 && propUsedCount === 0 && bestCombo >= 2) {
    return 3
  }

  if (trayCount <= 4 && propUsedCount <= 1) {
    return 2
  }

  return 1
}

function createDailyChallengeData(dateValue) {
  const date = dateValue ? new Date(`${dateValue}T00:00:00`) : new Date()
  const timestamp = Number.isNaN(date.getTime()) ? Date.now() : date.getTime()
  const dayIndex = Math.floor(timestamp / 86400000)
  const challengeLevel = 8 + (dayIndex % 6)
  const data = createLevelData(challengeLevel)

  return {
    ...data,
    mode: 'daily',
    levelType: '\u6bcf\u65e5\u6311\u6218',
    dailyKey: formatDailyKey(timestamp),
    difficultyScore: calculateDifficultyScore(data) + 8
  }
}

function formatDailyKey(timestamp) {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getPilePatternName(level) {
  return PILE_PATTERNS[Math.max(0, level - 2) % PILE_PATTERNS.length]
}

function createStackedPositions(count, layerCount, level) {
  const pattern = getPilePatternName(level)
  const positions = createPatternPositions(pattern, layerCount)
  fillPatternPositions(positions, count, layerCount, level)
  return spreadPositions(selectLayeredPositions(positions, count, layerCount), count + level)
}

function selectLayeredPositions(positions, count, layerCount) {
  const selected = []
  const byLayer = Array.from({ length: layerCount }, (_, layer) => {
    return positions.filter(item => item.layer === layer)
  })
  const baseTarget = layerCount > 1 ? Math.ceil(count * 0.58) : count

  selected.push(...byLayer[0].slice(0, baseTarget))

  for (let layer = 1; layer < layerCount && selected.length < count; layer++) {
    const remainingLayers = layerCount - layer
    const target = Math.ceil((count - selected.length) / remainingLayers)
    selected.push(...byLayer[layer].slice(0, target))
  }

  for (let layer = 0; layer < layerCount && selected.length < count; layer++) {
    byLayer[layer].forEach(item => {
      const exists = selected.some(selectedItem => {
        return selectedItem.row === item.row &&
          selectedItem.col === item.col &&
          selectedItem.layer === item.layer
      })
      if (!exists && selected.length < count) {
        selected.push(item)
      }
    })
  }

  return selected.slice(0, count)
}

function createPatternPositions(pattern, layerCount) {
  if (pattern === 'diamond') return createDiamondPositions(layerCount)
  if (pattern === 'islands') return createIslandPositions(layerCount)
  if (pattern === 'stairs') return createStairPositions(layerCount)
  return createCrossPositions(layerCount)
}

function createCrossPositions(layerCount) {
  const positions = []

  for (let row = 0; row <= 6; row++) {
    for (let col = 0; col <= 8; col++) {
      const inCross = row === 3 || col === 4 || Math.abs(row - 3) + Math.abs(col - 4) <= 2
      if (inCross) addPosition(positions, row * 2, col * 2, 0)
    }
  }

  for (let layer = 1; layer < layerCount; layer++) {
    for (let col = 2; col <= 6; col++) addPosition(positions, 6 + layer, col * 2 + layer, layer)
    for (let row = 1; row <= 5; row++) addPosition(positions, row * 2 + layer, 8 + layer, layer)
  }

  return positions
}

function createDiamondPositions(layerCount) {
  const positions = []

  for (let row = 0; row <= 7; row++) {
    for (let col = 1; col <= 8; col++) {
      if (Math.abs(row - 3.5) + Math.abs(col - 4.5) <= 4.5) {
        addPosition(positions, row * 2, col * 2, 0)
      }
    }
  }

  for (let layer = 1; layer < layerCount; layer++) {
    for (let row = 1; row <= 5; row++) {
      for (let col = 3; col <= 6; col++) {
        if (Math.abs(row - 3) + Math.abs(col - 4.5) <= 2.5) {
          addPosition(positions, row * 2 + layer, col * 2 + layer, layer)
        }
      }
    }
  }

  return positions
}

function createIslandPositions(layerCount) {
  const positions = []
  const islands = [
    { row: 0, col: 1 },
    { row: 0, col: 6 },
    { row: 4, col: 0 },
    { row: 4, col: 6 },
    { row: 2, col: 3 }
  ]

  islands.forEach(island => {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        addPosition(positions, (island.row + row) * 2, (island.col + col) * 2, 0)
      }
    }
  })

  for (let layer = 1; layer < layerCount; layer++) {
    for (let col = 2; col <= 7; col++) addPosition(positions, 4 + layer, col * 2 + layer, layer)
    for (let col = 1; col <= 5; col++) addPosition(positions, 8 + layer, col * 2 + layer, layer)
  }

  return positions
}

function createStairPositions(layerCount) {
  const positions = []

  for (let step = 0; step <= 7; step++) {
    for (let width = 0; width < 4; width++) {
      addPosition(positions, step * 2, (step + width) * 2 % 16, 0)
    }
  }

  for (let layer = 1; layer < layerCount; layer++) {
    for (let step = 1; step <= 6; step++) {
      addPosition(positions, step * 2 + layer, (step + 1) * 2 + layer, layer)
      addPosition(positions, step * 2 + layer, (step + 2) * 2 + layer, layer)
    }
  }

  return positions
}

function fillPatternPositions(positions, count, layerCount, seed) {
  let index = 0
  while (positions.length < count) {
    const layer = Math.min(layerCount - 1, index % Math.max(1, layerCount))
    const row = ((index * 3 + seed) % 8) * 2 + (layer > 0 ? layer : 0)
    const col = ((index * 5 + seed) % 9) * 2 + (layer > 0 ? layer : 0)
    addPosition(positions, row, col, layer)
    index++
  }
}

function addPosition(positions, row, col, layer) {
  const exists = positions.some(item => item.row === row && item.col === col && item.layer === layer)
  if (exists) return
  positions.push({ row, col, layer, width: 2, height: 2 })
}

function spreadPositions(positions, seed) {
  return positions
    .map((position, index) => ({
      position,
      order: (index * 11 + seed) % positions.length
    }))
    .sort((left, right) => left.order - right.order)
    .map(item => item.position)
}

function spreadTypes(types, seed) {
  return types
    .map((type, index) => ({
      type,
      order: (index * 7 + seed) % types.length
    }))
    .sort((left, right) => left.order - right.order)
    .map(item => item.type)
}

function markBlockedIngredients(ingredients) {
  return ingredients.map(item => {
    if (item.removed) {
      return { ...item, blocked: false }
    }

    const blocked = ingredients.some(other => {
      return !other.removed &&
        other.id !== item.id &&
        other.layer > item.layer &&
        rectanglesOverlap(item, other)
    })

    return { ...item, blocked }
  })
}

function rectanglesOverlap(left, right) {
  return left.col < right.col + right.width &&
    left.col + left.width > right.col &&
    left.row < right.row + right.height &&
    left.row + left.height > right.row
}

function fillTrayToFixedSize(list) {
  const result = [...list]
  while (result.length < TRAY_SIZE) {
    result.push(null)
  }
  return result.slice(0, TRAY_SIZE)
}

module.exports = {
  TRAY_SIZE,
  INGREDIENT_META,
  LEVEL_PACING,
  getLevelPacing,
  createLevelData,
  createDailyChallengeData,
  calculateStarRating,
  fillTrayToFixedSize,
  markBlockedIngredients
}
