const INGREDIENT_IMAGE_BASE = '/assets/ingredients'

const STOCK_MATERIAL_META = {
  tea: { type: 'tea', label: '茶底', icon: '茶', image: `${INGREDIENT_IMAGE_BASE}/tea.png` },
  milk: { type: 'milk', label: '牛奶', icon: '奶', image: `${INGREDIENT_IMAGE_BASE}/milk.png` },
  pearl: { type: 'pearl', label: '珍珠', icon: '珍', image: `${INGREDIENT_IMAGE_BASE}/pearl.png` },
  ice: { type: 'ice', label: '冰块', icon: '冰', image: `${INGREDIENT_IMAGE_BASE}/ice.png` },
  fruit: { type: 'fruit', label: '水果', icon: '果', image: `${INGREDIENT_IMAGE_BASE}/fruit.png` },
  syrup: { type: 'syrup', label: '糖浆', icon: '糖', image: `${INGREDIENT_IMAGE_BASE}/syrup.png` },
  cream: { type: 'cream', label: '奶盖', icon: '盖', image: `${INGREDIENT_IMAGE_BASE}/cream.png` }
}

const STOCK_TYPE_ALIAS = {
  cheese: 'cream'
}

const PREP_MATCH_TO_STOCK = {
  tea: 'tea',
  milk: 'milk',
  pearl: 'pearl',
  ice: 'ice',
  coconut: 'fruit',
  sugar: 'syrup',
  pudding: 'cream'
}

const DAY_CONFIG = {
  totalSeconds: 180,
  prepSeconds: 55,
  collectBoardSize: 30,
  collectMatchReward: 3,
  collectTargetBonus: 2,
  maxMissedCustomers: 3,
  baseStock: {
    tea: 5,
    milk: 5
  },
  tempPurchaseConfig: {
    tea: { amount: 5, cost: 10 },
    milk: { amount: 5, cost: 10 },
    pearl: { amount: 3, cost: 15 },
    ice: { amount: 3, cost: 12 },
    fruit: { amount: 3, cost: 18 },
    syrup: { amount: 3, cost: 15 },
    cream: { amount: 2, cost: 20 },
    cheese: { amount: 2, cost: 20 }
  }
}

function createEmptyStock() {
  return Object.keys(STOCK_MATERIAL_META).reduce((result, type) => {
    result[type] = 0
    return result
  }, {})
}

function normalizeStock(stock) {
  const result = createEmptyStock()
  Object.keys(stock || {}).forEach(type => {
    const stockType = getCanonicalStockType(type)
    if (!Object.prototype.hasOwnProperty.call(result, stockType)) return
    result[stockType] += Math.max(0, Number(stock[type] || 0))
  })
  return result
}

function getCanonicalStockType(type) {
  return STOCK_TYPE_ALIAS[type] || type
}

function getStockTypeFromPrepType(type) {
  return getCanonicalStockType(PREP_MATCH_TO_STOCK[type] || '')
}

function addStock(stock, type, count) {
  const result = normalizeStock(stock)
  const stockType = getCanonicalStockType(type)
  if (!stockType || !Object.prototype.hasOwnProperty.call(result, stockType)) return result
  result[stockType] += Math.max(0, Number(count || 0))
  return result
}

function addStockBatch(stock, batch) {
  return Object.keys(batch || {}).reduce((result, type) => {
    return addStock(result, type, batch[type])
  }, normalizeStock(stock))
}

function countMaterialTypes(types) {
  return (types || []).reduce((result, type) => {
    const stockType = getCanonicalStockType(type)
    result[stockType] = (result[stockType] || 0) + 1
    return result
  }, {})
}

function hasStockForTypes(stock, types) {
  const current = normalizeStock(stock)
  const needed = countMaterialTypes(types)
  return Object.keys(needed).every(type => current[type] >= needed[type])
}

function consumeStockForTypes(stock, types) {
  const current = normalizeStock(stock)
  if (!hasStockForTypes(current, types)) {
    return {
      ok: false,
      stock: current
    }
  }

  const needed = countMaterialTypes(types)
  Object.keys(needed).forEach(type => {
    current[type] -= needed[type]
  })

  return {
    ok: true,
    stock: current
  }
}

function createStockList(stock) {
  const current = normalizeStock(stock)
  return Object.keys(STOCK_MATERIAL_META).map(type => ({
    ...STOCK_MATERIAL_META[type],
    count: current[type]
  }))
}

function getMissingStockItems(stock, types) {
  const current = normalizeStock(stock)
  const needed = countMaterialTypes(types)
  return Object.keys(needed)
    .filter(type => current[type] < needed[type])
    .map(type => ({
      ...(STOCK_MATERIAL_META[type] || { type, label: type, icon: '', image: '' }),
      need: needed[type],
      have: current[type] || 0,
      missing: needed[type] - (current[type] || 0)
    }))
}

function getRecipeTypes(order) {
  if (Array.isArray(order)) return order
  if (order && Array.isArray(order.ingredients)) return order.ingredients
  if (order && order.recipe && Array.isArray(order.recipe.ingredients)) return order.recipe.ingredients
  return []
}

function checkMissingIngredients(order, inventory) {
  return getMissingStockItems(inventory, getRecipeTypes(order))
}

function getRestockPlan(missingItems) {
  const items = (missingItems || [])
    .filter(item => item && item.type)
    .map(item => {
      const config = DAY_CONFIG.tempPurchaseConfig[item.type] || { amount: 3, cost: 50 }
      return {
        ...item,
        amount: config.amount,
        cost: config.cost
      }
    })

  if (!items.length) return null

  const cost = items.reduce((sum, item) => sum + item.cost, 0)
  const detailText = items.map(item => `${item.label}+${item.amount}`).join('、')

  return {
    items,
    cost,
    detailText,
    text: `临时采购 ${cost} 金币`
  }
}

function temporaryRestock(stock, plan) {
  return (plan && plan.items ? plan.items : []).reduce((result, item) => {
    return addStock(result, item.type, item.amount)
  }, normalizeStock(stock))
}

function getTempPurchaseOffer(missingItems) {
  return getRestockPlan(missingItems)
}

function createDailyStats() {
  return {
    grossRevenue: 0,
    restockCost: 0,
    netProfit: 0,
    completedOrders: 0,
    skippedCustomers: 0,
    maxCombo: 0
  }
}

function normalizeDailyStats(stats) {
  const source = stats || {}
  const grossRevenue = Math.max(0, Number(source.grossRevenue || 0))
  const restockCost = Math.max(0, Number(source.restockCost || 0))

  return {
    grossRevenue,
    restockCost,
    netProfit: grossRevenue - restockCost,
    completedOrders: Math.max(0, Number(source.completedOrders || 0)),
    skippedCustomers: Math.max(0, Number(source.skippedCustomers || 0)),
    maxCombo: Math.max(0, Number(source.maxCombo || 0))
  }
}

function recordOrderRevenue(stats, amount, combo) {
  const current = normalizeDailyStats(stats)
  const grossRevenue = current.grossRevenue + Math.max(0, Number(amount || 0))
  const maxCombo = Math.max(current.maxCombo, Math.max(0, Number(combo || 0)))

  return normalizeDailyStats({
    ...current,
    grossRevenue,
    completedOrders: current.completedOrders + 1,
    maxCombo
  })
}

function recordRestockCost(stats, cost) {
  const current = normalizeDailyStats(stats)
  return normalizeDailyStats({
    ...current,
    restockCost: current.restockCost + Math.max(0, Number(cost || 0))
  })
}

function recordSkippedCustomer(stats) {
  const current = normalizeDailyStats(stats)
  return normalizeDailyStats({
    ...current,
    skippedCustomers: current.skippedCustomers + 1
  })
}

function createDailySettlement(stats, inventory, extra) {
  const current = normalizeDailyStats(stats)
  const stock = normalizeStock(inventory)
  const stockList = createStockList(stock)

  return {
    ...(extra || {}),
    ...current,
    remainingInventory: stock,
    stockList: stockList.filter(item => item.count > 0),
    allStockList: stockList,
    rewardGold: current.grossRevenue,
    tempPurchaseGold: current.restockCost,
    netGold: current.netProfit,
    completedCount: current.completedOrders,
    missedCustomerCount: current.skippedCustomers
  }
}

function pickForecastRecipes(recipes) {
  const source = (recipes || []).filter(recipe => recipe && recipe.id)
  if (!source.length) return []

  const targetCount = source.length < 3
    ? source.length
    : 2 + Math.floor(Math.random() * 2)
  const shuffled = [...source]

  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = shuffled[index]
    shuffled[index] = shuffled[swapIndex]
    shuffled[swapIndex] = current
  }

  return shuffled.slice(0, targetCount).map(recipe => ({ ...recipe }))
}

function getRecommendedIngredients(hotRecipes, inventory) {
  const stock = normalizeStock(inventory)
  const counter = (hotRecipes || []).reduce((result, recipe) => {
    ;(recipe.ingredients || []).forEach(type => {
      const stockType = getCanonicalStockType(type)
      result[stockType] = (result[stockType] || 0) + 1
    })
    return result
  }, {})

  const items = Object.keys(counter)
    .map(type => {
      const meta = STOCK_MATERIAL_META[type] || { type, label: type, icon: '', image: '' }
      const demand = counter[type]
      const count = Number(stock[type] || 0)
      const priority = demand * 10 - Math.min(count, 12)

      return {
        ...meta,
        demand,
        count,
        priority,
        enough: count >= demand * 4
      }
    })
    .sort((left, right) => {
      if (right.priority !== left.priority) return right.priority - left.priority
      if (right.demand !== left.demand) return right.demand - left.demand
      return left.count - right.count
    })

  const focused = items.filter(item => !item.enough || item.priority > 0)
  return (focused.length ? focused : items).slice(0, 5)
}

function generateDailyForecast(unlockedRecipes, inventory) {
  const hotRecipes = pickForecastRecipes(unlockedRecipes)
  const recommendedIngredients = getRecommendedIngredients(hotRecipes, inventory)

  return {
    hotRecipes,
    recommendedIngredients
  }
}

function getCollectTargetsFromForecast(forecast) {
  const recommended = forecast && forecast.recommendedIngredients || []
  const recipeTypes = (forecast && forecast.hotRecipes || []).reduce((result, recipe) => {
    ;(recipe.ingredients || []).forEach(type => {
      const stockType = getCanonicalStockType(type)
      if (!result.includes(stockType)) result.push(stockType)
    })
    return result
  }, [])
  const recommendedTypes = recommended
    .map(item => getCanonicalStockType(item && item.type))
    .filter(Boolean)

  const targetTypes = [...recommendedTypes, ...recipeTypes]
    .filter((type, index, list) => list.indexOf(type) === index)
    .slice(0, 2)

  return (targetTypes.length ? targetTypes : ['tea', 'milk']).map(type => ({
    ...(STOCK_MATERIAL_META[type] || { type, label: type, icon: '', image: '' }),
    type
  }))
}

function getWeightedCollectMaterial(collectTargets) {
  const targetMap = (collectTargets || []).reduce((result, item) => {
    if (item && item.type) result[getCanonicalStockType(item.type)] = true
    return result
  }, {})
  const weightedTypes = Object.keys(STOCK_MATERIAL_META).reduce((result, type) => {
    const weight = targetMap[type] ? 4 : 1
    for (let count = 0; count < weight; count++) result.push(type)
    return result
  }, [])
  const type = weightedTypes[Math.floor(Math.random() * weightedTypes.length)] || 'tea'

  return {
    ...STOCK_MATERIAL_META[type],
    type,
    isTarget: Boolean(targetMap[type]),
    selected: false,
    visualState: 'normal'
  }
}

function generateCollectBoard(options) {
  const size = Math.max(9, Number(options && options.size || DAY_CONFIG.collectBoardSize))
  const collectTargets = options && options.collectTargets || []

  return Array.from({ length: size }, (_, index) => ({
    index,
    collectId: `collect_${Date.now()}_${index}_${Math.floor(Math.random() * 100000)}`,
    ...getWeightedCollectMaterial(collectTargets)
  }))
}

function syncCollectBoardSelection(board, selectedTiles) {
  const selectedMap = (selectedTiles || []).reduce((result, item) => {
    result[Number(item.index)] = true
    return result
  }, {})

  return (board || []).map((item, index) => {
    const selected = Boolean(selectedMap[index])
    return {
      ...item,
      index,
      selected,
      visualState: selected ? 'selected' : 'normal'
    }
  })
}

function selectCollectTile(board, selectedTiles, index) {
  const safeIndex = Number(index)
  const tiles = board || []
  const tile = tiles[safeIndex]
  if (!tile) {
    return {
      board: syncCollectBoardSelection(tiles, selectedTiles),
      selectedTiles: selectedTiles || []
    }
  }

  const existing = (selectedTiles || []).find(item => Number(item.index) === safeIndex)
  const nextSelected = existing
    ? (selectedTiles || []).filter(item => Number(item.index) !== safeIndex)
    : [
      ...(selectedTiles || []),
      {
        index: safeIndex,
        type: tile.type,
        label: tile.label,
        icon: tile.icon,
        image: tile.image,
        isTarget: tile.isTarget
      }
    ].slice(0, 3)

  return {
    board: syncCollectBoardSelection(tiles, nextSelected),
    selectedTiles: nextSelected
  }
}

function refillCollectTiles(board, indices, collectTargets, visualState) {
  const refillMap = (indices || []).reduce((result, index) => {
    result[Number(index)] = true
    return result
  }, {})

  return (board || []).map((item, index) => {
    if (!refillMap[index]) {
      return {
        ...item,
        index,
        selected: false,
        visualState: 'normal'
      }
    }

    return {
      index,
      collectId: `collect_${Date.now()}_${index}_${Math.floor(Math.random() * 100000)}`,
      ...getWeightedCollectMaterial(collectTargets),
      visualState: visualState || 'refilled'
    }
  })
}

function setCollectTilesVisualState(board, indices, visualState) {
  const stateMap = (indices || []).reduce((result, index) => {
    result[Number(index)] = true
    return result
  }, {})

  return (board || []).map((item, index) => ({
    ...item,
    index,
    selected: visualState === 'selected' ? Boolean(stateMap[index]) : false,
    visualState: stateMap[index] ? visualState : 'normal'
  }))
}

function normalizeCollectVisualState(board) {
  return (board || []).map((item, index) => ({
    ...item,
    index,
    selected: false,
    visualState: 'normal'
  }))
}

function resolveCollectSelection(board, selectedTiles, collectTargets) {
  const selected = selectedTiles || []
  if (selected.length < 3) {
    return {
      status: 'pending',
      board: syncCollectBoardSelection(board, selected),
      selectedTiles: selected
    }
  }

  const firstType = selected[0] && selected[0].type
  const matched = Boolean(firstType) && selected.every(item => item.type === firstType)
  const selectedIndices = selected.map(item => item.index)

  if (!matched) {
    return {
      status: 'error',
      board: setCollectTilesVisualState(board, selectedIndices, 'error'),
      resetBoard: normalizeCollectVisualState(board),
      selectedTiles: []
    }
  }

  const targetMap = (collectTargets || []).reduce((result, item) => {
    if (item && item.type) result[getCanonicalStockType(item.type)] = true
    return result
  }, {})
  const type = getCanonicalStockType(firstType)
  const reward = DAY_CONFIG.collectMatchReward + (targetMap[type] ? DAY_CONFIG.collectTargetBonus : 0)
  const refilledBoard = refillCollectTiles(board, selectedIndices, collectTargets, 'refilled')

  return {
    status: 'success',
    type,
    reward,
    isTarget: Boolean(targetMap[type]),
    board: setCollectTilesVisualState(board, selectedIndices, 'matched'),
    refilledBoard,
    resetBoard: normalizeCollectVisualState(refilledBoard),
    selectedTiles: []
  }
}

module.exports = {
  STOCK_MATERIAL_META,
  PREP_MATCH_TO_STOCK,
  DAY_CONFIG,
  createEmptyStock,
  normalizeStock,
  getStockTypeFromPrepType,
  addStock,
  addStockBatch,
  hasStockForTypes,
  consumeStockForTypes,
  createStockList,
  getMissingStockItems,
  getCanonicalStockType,
  checkMissingIngredients,
  getRestockPlan,
  temporaryRestock,
  getTempPurchaseOffer,
  createDailyStats,
  normalizeDailyStats,
  recordOrderRevenue,
  recordRestockCost,
  recordSkippedCustomer,
  createDailySettlement,
  generateDailyForecast,
  getRecommendedIngredients,
  getCollectTargetsFromForecast,
  generateCollectBoard,
  getWeightedCollectMaterial,
  selectCollectTile,
  resolveCollectSelection,
  refillCollectTiles,
  setCollectTilesVisualState,
  normalizeCollectVisualState
}
