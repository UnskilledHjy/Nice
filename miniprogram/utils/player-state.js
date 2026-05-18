const {
  createInitialRecipeState,
  normalizeRecipeState
} = require('./recipes')
const {
  createInitialStorageState,
  normalizeStorageState
} = require('./storage')
const {
  BOOSTER_LIST
} = require('./boosters')
const {
  createEmptyStock,
  normalizeStock
} = require('./day-cycle')

const PLAYER_STATE_STORAGE_KEY = 'milkTeaPlayerStateV1'
const DEFAULT_GOLD = 1280
const DEFAULT_DIAMOND = 36

function normalizeNonNegativeInteger(value, fallback) {
  const numberValue = Number(value)
  if (!Number.isFinite(numberValue)) return fallback
  return Math.max(0, Math.floor(numberValue))
}

function createDefaultPlayerState() {
  return {
    gold: DEFAULT_GOLD,
    diamond: DEFAULT_DIAMOND,
    boosterInventory: {},
    inventory: createEmptyStock(),
    recipes: createInitialRecipeState(),
    storage: createInitialStorageState(),
    highestLevel: 1,
    guide: {
      level1Done: false,
      level2Done: false,
      shopDone: false
    }
  }
}

function normalizeBoosterInventory(inventory) {
  const source = inventory || {}
  return BOOSTER_LIST.reduce((result, booster) => {
    const count = normalizeNonNegativeInteger(source[booster.id], 0)
    if (count > 0) result[booster.id] = count
    return result
  }, {})
}

function normalizePlayerState(playerState) {
  const defaults = createDefaultPlayerState()
  const source = playerState || {}
  const sourceGuide = source.guide || {}

  return {
    gold: normalizeNonNegativeInteger(source.gold, defaults.gold),
    diamond: normalizeNonNegativeInteger(source.diamond, defaults.diamond),
    boosterInventory: normalizeBoosterInventory(source.boosterInventory),
    inventory: normalizeStock(source.inventory || defaults.inventory),
    recipes: normalizeRecipeState(source.recipes || defaults.recipes),
    storage: normalizeStorageState(source.storage || defaults.storage),
    highestLevel: Math.max(1, normalizeNonNegativeInteger(source.highestLevel, defaults.highestLevel)),
    guide: {
      level1Done: Boolean(sourceGuide.level1Done),
      level2Done: Boolean(sourceGuide.level2Done),
      shopDone: Boolean(sourceGuide.shopDone)
    }
  }
}

function canUseWxStorage() {
  return typeof wx !== 'undefined' &&
    wx &&
    typeof wx.getStorageSync === 'function' &&
    typeof wx.setStorageSync === 'function'
}

function loadPlayerState() {
  if (!canUseWxStorage()) return createDefaultPlayerState()

  try {
    const storedState = wx.getStorageSync(PLAYER_STATE_STORAGE_KEY)
    return normalizePlayerState(storedState)
  } catch (error) {
    return createDefaultPlayerState()
  }
}

function savePlayerState(playerState) {
  const normalizedState = normalizePlayerState(playerState)

  if (!canUseWxStorage()) return normalizedState

  try {
    wx.setStorageSync(PLAYER_STATE_STORAGE_KEY, normalizedState)
  } catch (error) {
    return normalizedState
  }

  return normalizedState
}

function loadPlayerStateToApp(app) {
  const playerState = loadPlayerState()
  if (app) {
    app.globalData = {
      ...(app.globalData || {}),
      ...playerState
    }
  }
  return playerState
}

function saveGlobalPlayerState(globalData) {
  return savePlayerState(normalizePlayerState(globalData))
}

function updateGlobalPlayerState(app, patch) {
  const currentState = normalizePlayerState(app && app.globalData)
  const patchValue = typeof patch === 'function' ? patch(currentState) : patch
  const nextState = normalizePlayerState({
    ...currentState,
    ...(patchValue || {})
  })

  if (app) {
    app.globalData = {
      ...(app.globalData || {}),
      ...nextState
    }
  }

  savePlayerState(nextState)
  return nextState
}

module.exports = {
  PLAYER_STATE_STORAGE_KEY,
  createDefaultPlayerState,
  normalizePlayerState,
  loadPlayerState,
  savePlayerState,
  loadPlayerStateToApp,
  saveGlobalPlayerState,
  updateGlobalPlayerState
}
