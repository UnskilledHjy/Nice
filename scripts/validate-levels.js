const assert = require('assert')
const {
  INGREDIENT_META,
  createLevelData,
  calculateStarRating,
  createDailyChallengeData
} = require('../miniprogram/utils/levels')
const {
  calculateCustomerReward,
  calculateStreakMultiplier
} = require('../miniprogram/utils/economy')
const {
  BOOSTER_LIST,
  canAffordBooster,
  purchaseBooster
} = require('../miniprogram/utils/boosters')
const {
  createInitialRecipeState,
  getAvailableRecipes,
  unlockRecipesForLevel,
  upgradeRecipe
} = require('../miniprogram/utils/recipes')
const {
  createInitialStorageState,
  getStorageCapacity,
  upgradeStorage
} = require('../miniprogram/utils/storage')

function countAvailableMatches(ingredients) {
  const counts = {}
  ingredients.forEach(item => {
    counts[item.type] = (counts[item.type] || 0) + 1
  })

  return Object.values(counts).reduce((total, count) => {
    return total + Math.floor(count / 3)
  }, 0)
}

const levels = [1, 2, 3, 4, 5, 6]
const targetCounts = levels.map(level => createLevelData(level).targetCount)
const levelDataList = levels.map(level => createLevelData(level))

Object.entries(INGREDIENT_META).forEach(([type, meta]) => {
  assert(
    meta.shapeClass,
    `ingredient type ${type} should define a shapeClass for object-style rendering`
  )
})

assert(
  INGREDIENT_META.sugar,
  'sugar should exist as a matchable ingredient for sweetness orders'
)

assert(
  targetCounts[2] > targetCounts[1],
  `level 3 should be harder than level 2, got ${targetCounts[2]} <= ${targetCounts[1]}`
)

assert(
  new Set(targetCounts.slice(2)).size > 1,
  `levels 3+ should not repeat the same target forever, got ${targetCounts.slice(2).join(', ')}`
)

for (const level of levels) {
  const data = createLevelData(level)
  const availableMatches = countAvailableMatches(data.ingredients)
  assert(
    availableMatches >= data.targetCount,
    `level ${level} needs ${data.targetCount} matches, but only has ${availableMatches}`
  )

  data.ingredients.forEach(item => {
    assert(
      Number.isFinite(item.row) &&
        Number.isFinite(item.col) &&
        Number.isFinite(item.layer) &&
        Number.isFinite(item.width) &&
        Number.isFinite(item.height),
      `level ${level} ingredient ${item.id} should include board position fields`
    )
  })

  assert(
    data.levelType,
    `level ${level} should expose a levelType for pacing`
  )

  assert(
    Number.isFinite(data.difficultyScore),
    `level ${level} should expose a numeric difficultyScore`
  )

  assert(
    Number.isFinite(data.timeLimit) && data.timeLimit > 0,
    `level ${level} should expose a positive countdown timeLimit`
  )

  assert(
    Array.isArray(data.customers) && data.customers.length === data.targetCount,
    `level ${level} should expose a customer queue matching targetCount`
  )

  const requiredGroups = {}
  data.customers.forEach(customer => {
    assert(customer.name, `level ${level} customer should have a display name`)
    assert(customer.drinkName, `level ${level} customer should have a drinkName`)
    assert(
      Number.isInteger(customer.basePrice) && customer.basePrice > 0,
      `level ${level} customer ${customer.name} should have a positive basePrice`
    )
    assert(
      Number.isInteger(customer.patienceLimit) && customer.patienceLimit >= 30,
      `level ${level} customer ${customer.name} should have a usable patienceLimit`
    )
    assert(
      Array.isArray(customer.requirements) && customer.requirements.length > 0,
      `level ${level} customer ${customer.name} should have requirements`
    )

    customer.requirements.forEach(requirement => {
      assert(
        INGREDIENT_META[requirement.type],
        `level ${level} requirement type ${requirement.type} should be matchable`
      )
      assert(
        Number.isInteger(requirement.count) && requirement.count > 0,
        `level ${level} requirement ${requirement.type} should have a positive count`
      )
      requiredGroups[requirement.type] = (requiredGroups[requirement.type] || 0) + requirement.count
    })
  })

  const availableGroups = {}
  const positionKeys = new Set()
  data.ingredients.forEach(item => {
    availableGroups[item.type] = (availableGroups[item.type] || 0) + 1
    const positionKey = `${item.row},${item.col},${item.layer}`
    assert(
      !positionKeys.has(positionKey),
      `level ${level} has overlapping ingredients at row ${item.row}, col ${item.col}, layer ${item.layer}`
    )
    positionKeys.add(positionKey)
  })

  Object.entries(requiredGroups).forEach(([type, count]) => {
    const totalPieces = availableGroups[type] || 0
    const available = Math.floor(totalPieces / 3)
    assert(
      available >= count,
      `level ${level} needs ${count} ${type} match groups for orders, but only has ${totalPieces} pieces`
    )
  })
}

for (let index = 1; index < levelDataList.length; index++) {
  const previous = levelDataList[index - 1]
  const current = levelDataList[index]
  const spike = current.difficultyScore - previous.difficultyScore

  assert(
    spike <= 50,
    `difficulty spike from level ${previous.level} to ${current.level} is too high: ${spike}`
  )
}

const level1 = createLevelData(1)
assert(
  new Set(level1.ingredients.map(item => item.layer)).size === 1,
  'level 1 should remain a single-layer tutorial'
)

for (const level of levels.slice(1)) {
  const data = createLevelData(level)
  const layers = new Set(data.ingredients.map(item => item.layer))
  const blockedCount = data.ingredients.filter(item => item.blocked).length
  const hasStaggeredCoordinate = data.ingredients.some(item => item.row % 2 !== 0 || item.col % 2 !== 0)

  assert(
    layers.size > 1,
    `level ${level} should use stacked layers`
  )

  assert(
    blockedCount > 0,
    `level ${level} should start with at least one blocked ingredient`
  )

  assert(
    data.layoutPattern,
    `level ${level} should expose the pile layout pattern`
  )

  assert(
    hasStaggeredCoordinate,
    `level ${level} should include staggered coordinates instead of a plain grid`
  )
}

const layoutPatterns = new Set(levels.slice(1).map(level => createLevelData(level).layoutPattern))
assert(
  layoutPatterns.size >= 3,
  `levels 2+ should rotate at least 3 pile patterns, got ${[...layoutPatterns].join(', ')}`
)

assert.strictEqual(
  calculateStarRating({ trayCount: 0, propUsedCount: 0, bestCombo: 2, status: 'win' }),
  3,
  'clean combo win should grant 3 stars'
)

assert.strictEqual(
  calculateStarRating({ trayCount: 3, propUsedCount: 1, bestCombo: 1, status: 'win' }),
  2,
  'moderate win should grant 2 stars'
)

assert.strictEqual(
  calculateStarRating({ trayCount: 6, propUsedCount: 3, bestCombo: 1, status: 'win' }),
  1,
  'messy win should still grant 1 star'
)

const dailyA = createDailyChallengeData('2026-04-27')
const dailyB = createDailyChallengeData('2026-04-27')
assert.strictEqual(dailyA.level, dailyB.level, 'daily challenge should be stable for the same date')
assert.strictEqual(dailyA.mode, 'daily', 'daily challenge should expose daily mode')
assert.strictEqual(dailyA.levelType, '\u6bcf\u65e5\u6311\u6218', 'daily challenge should use daily challenge level type')
assert(dailyA.targetCount >= 3, 'daily challenge should be meatier than the tutorial')

const sampleCustomer = {
  basePrice: 100,
  patienceLeft: 30,
  patienceLimit: 60
}
const firstReward = calculateCustomerReward(sampleCustomer, 1)
const streakReward = calculateCustomerReward(sampleCustomer, 3)
assert(firstReward.total > sampleCustomer.basePrice, 'customer reward should include a time bonus')
assert(streakReward.total > firstReward.total, 'service streak should increase customer reward')
assert.strictEqual(calculateStreakMultiplier(4), 2, 'long service streak should cap at x2')

assert(BOOSTER_LIST.length >= 4, 'booster list should expose core purchasable helper items')
assert(canAffordBooster(160, 'seal'), 'player with enough gold should afford seal booster')
assert(!canAffordBooster(10, 'seal'), 'player with too little gold should not afford seal booster')
assert.strictEqual(purchaseBooster(160, 'seal').gold, 0, 'purchasing booster should deduct gold')

const initialRecipes = createInitialRecipeState()
assert.strictEqual(
  getAvailableRecipes(initialRecipes, 1).length,
  1,
  'new players should start with only the starter recipe'
)

const unlockedForLevel2 = unlockRecipesForLevel(initialRecipes, 2)
assert(
  unlockedForLevel2.unlocked.some(recipe => recipe.id === 'pudding_milk_tea'),
  'clearing level 1 should unlock the level 2 pudding recipe'
)

const upgradedRecipeResult = upgradeRecipe(unlockedForLevel2.recipeState, 999, 'pudding_milk_tea')
assert(upgradedRecipeResult.ok, 'unlocked recipes should be upgradeable with enough gold')
assert(
  upgradedRecipeResult.recipe.basePrice > 100 &&
    upgradedRecipeResult.recipe.patienceLimit > 60,
  'recipe upgrades should improve price and patience'
)

const initialStorage = createInitialStorageState()
assert.strictEqual(getStorageCapacity(initialStorage), 1, 'cold storage should start with 1 slot')
const upgradedStorage = upgradeStorage(initialStorage, 300)
assert(upgradedStorage.ok, 'cold storage should upgrade with enough gold')
assert.strictEqual(getStorageCapacity(upgradedStorage.storageState), 2, 'cold storage level 2 should have 2 slots')

console.log('OK level match availability, stack diversity, and retention systems')
