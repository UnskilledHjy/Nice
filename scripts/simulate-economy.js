const {
  createLevelData
} = require('../miniprogram/utils/levels')
const {
  calculateCustomerReward
} = require('../miniprogram/utils/economy')
const {
  BOOSTER_CONFIG
} = require('../miniprogram/utils/boosters')
const {
  RECIPE_LIST,
  createInitialRecipeState,
  createRecipeShopList,
  unlockRecipesForLevel,
  upgradeRecipe
} = require('../miniprogram/utils/recipes')
const {
  createInitialStorageState,
  createStorageUpgradeInfo,
  upgradeStorage
} = require('../miniprogram/utils/storage')
const {
  createDefaultPlayerState
} = require('../miniprogram/utils/player-state')

const DEFAULT_OPTIONS = {
  levelCount: 20,
  patienceRatio: 0.65,
  reserveGold: 240
}

function simulateLevelReward(levelData, patienceRatio) {
  return (levelData.customers || []).reduce((result, customer, index) => {
    const patienceLimit = Math.max(1, Number(customer.patienceLimit || 1))
    const reward = calculateCustomerReward({
      ...customer,
      patienceLimit,
      patienceLeft: Math.round(patienceLimit * patienceRatio)
    }, index + 1)

    result.total += reward.total
    result.customers.push({
      id: customer.id,
      drinkName: customer.drinkName,
      reward: reward.total,
      multiplier: reward.multiplier
    })
    return result
  }, {
    total: 0,
    customers: []
  })
}

function getNextRecipeUpgrade(recipeState) {
  const candidates = createRecipeShopList(recipeState)
    .filter(recipe => recipe.unlocked && recipe.level > 0 && recipe.level < 3)
    .map(recipe => ({
      type: 'recipe',
      id: recipe.id,
      name: recipe.name,
      cost: recipe.nextUpgradeCost,
      level: recipe.level
    }))
    .filter(item => item.cost > 0)
    .sort((left, right) => left.cost - right.cost)

  return candidates[0] || null
}

function getNextStorageUpgrade(storageState) {
  const info = createStorageUpgradeInfo(storageState)
  if (info.level >= info.maxLevel) return null
  return {
    type: 'storage',
    id: 'cold_storage',
    name: '冰柜容量',
    cost: info.nextUpgradeCost,
    level: info.level
  }
}

function chooseUpgrade({ gold, recipeState, storageState, reserveGold }) {
  const recipeUpgrade = getNextRecipeUpgrade(recipeState)
  const storageUpgrade = getNextStorageUpgrade(storageState)
  const candidates = [recipeUpgrade, storageUpgrade]
    .filter(Boolean)
    .filter(item => gold - item.cost >= reserveGold)

  if (!candidates.length) return null

  return candidates.sort((left, right) => {
    if (left.type !== right.type) return left.type === 'recipe' ? -1 : 1
    return left.cost - right.cost
  })[0]
}

function applyUpgrade(action, state) {
  if (!action) return state

  if (action.type === 'recipe') {
    const result = upgradeRecipe(state.recipeState, state.gold, action.id)
    if (!result.ok) return state
    return {
      ...state,
      gold: result.gold,
      recipeState: result.recipeState,
      actionText: `${result.recipe.name} Lv.${result.recipe.recipeLevel}`
    }
  }

  if (action.type === 'storage') {
    const result = upgradeStorage(state.storageState, state.gold)
    if (!result.ok) return state
    return {
      ...state,
      gold: result.gold,
      storageState: result.storageState,
      actionText: `冰柜 Lv.${result.storageState.level}`
    }
  }

  return state
}

function simulateEconomy(options = {}) {
  const config = {
    ...DEFAULT_OPTIONS,
    ...options
  }
  const defaultPlayerState = createDefaultPlayerState()
  let gold = Number(config.startGold || defaultPlayerState.gold)
  let recipeState = createInitialRecipeState()
  let storageState = createInitialStorageState()
  const rows = []

  for (let level = 1; level <= config.levelCount; level++) {
    const levelData = createLevelData(level, recipeState)
    const reward = simulateLevelReward(levelData, config.patienceRatio)
    const beforeGold = gold
    gold += reward.total

    const unlockResult = unlockRecipesForLevel(recipeState, level + 1)
    recipeState = unlockResult.recipeState

    const nextRecipeUpgrade = getNextRecipeUpgrade(recipeState)
    const nextStorageUpgrade = getNextStorageUpgrade(storageState)
    const action = chooseUpgrade({
      gold,
      recipeState,
      storageState,
      reserveGold: config.reserveGold
    })
    const upgraded = applyUpgrade(action, {
      gold,
      recipeState,
      storageState,
      actionText: ''
    })

    gold = upgraded.gold
    recipeState = upgraded.recipeState
    storageState = upgraded.storageState

    rows.push({
      level,
      customers: levelData.targetCount,
      difficultyScore: levelData.difficultyScore,
      reward: reward.total,
      beforeGold,
      afterRewardGold: beforeGold + reward.total,
      afterSpendGold: gold,
      unlockedRecipes: unlockResult.unlocked.map(recipe => recipe.name),
      nextRecipeCost: nextRecipeUpgrade ? nextRecipeUpgrade.cost : 0,
      nextStorageCost: nextStorageUpgrade ? nextStorageUpgrade.cost : 0,
      action: upgraded.actionText || '',
      canBuyEmergencyKit: gold >= BOOSTER_CONFIG.seal.cost + BOOSTER_CONFIG.addTime.cost
    })
  }

  return {
    options: config,
    rows,
    finalGold: gold,
    recipeState,
    storageState
  }
}

function pad(value, width) {
  const text = String(value)
  const visibleLength = Array.from(text).length
  return text + ' '.repeat(Math.max(0, width - visibleLength))
}

function renderEconomyTable(result) {
  const headers = ['关卡', '顾客', '收入', '收入后', '消费后', '下个配方', '冰柜', '动作', '解锁']
  const widths = [6, 6, 8, 8, 8, 10, 8, 22, 22]
  const lines = [
    headers.map((header, index) => pad(header, widths[index])).join(''),
    widths.map(width => '-'.repeat(width - 1)).join(' ')
  ]

  result.rows.forEach(row => {
    lines.push([
      row.level,
      row.customers,
      row.reward,
      row.afterRewardGold,
      row.afterSpendGold,
      row.nextRecipeCost || '-',
      row.nextStorageCost || '-',
      row.action || '-',
      row.unlockedRecipes.join(', ') || '-'
    ].map((value, index) => pad(value, widths[index])).join(''))
  })

  lines.push('')
  lines.push(`最终金币：${result.finalGold}`)
  lines.push(`模拟参数：剩余耐心 ${(result.options.patienceRatio * 100).toFixed(0)}%，保留救急金 ${result.options.reserveGold}`)
  return lines.join('\n')
}

if (require.main === module) {
  const result = simulateEconomy()
  console.log(renderEconomyTable(result))
}

module.exports = {
  simulateLevelReward,
  simulateEconomy,
  renderEconomyTable
}
