const STORAGE_MAX_LEVEL = 4
const STORAGE_UPGRADE_COSTS = [0, 700, 1800, 5200]

function createInitialStorageState() {
  return {
    level: 1
  }
}

function normalizeStorageState(storageState) {
  const level = Math.max(1, Math.min(STORAGE_MAX_LEVEL, Number(storageState && storageState.level || 1)))
  return { level }
}

function getStorageCapacity(storageState) {
  return normalizeStorageState(storageState).level
}

function createStorageUpgradeInfo(storageState) {
  const state = normalizeStorageState(storageState)
  return {
    level: state.level,
    capacity: state.level,
    maxLevel: STORAGE_MAX_LEVEL,
    nextUpgradeCost: state.level >= STORAGE_MAX_LEVEL ? 0 : STORAGE_UPGRADE_COSTS[state.level]
  }
}

function upgradeStorage(storageState, gold) {
  const state = normalizeStorageState(storageState)
  const currentGold = Number(gold || 0)

  if (state.level >= STORAGE_MAX_LEVEL) {
    return {
      ok: false,
      reason: 'max_level',
      gold: currentGold,
      storageState: state
    }
  }

  const cost = STORAGE_UPGRADE_COSTS[state.level]
  if (currentGold < cost) {
    return {
      ok: false,
      reason: 'not_enough_gold',
      gold: currentGold,
      storageState: state
    }
  }

  return {
    ok: true,
    gold: currentGold - cost,
    storageState: {
      level: state.level + 1
    },
    cost
  }
}

module.exports = {
  STORAGE_MAX_LEVEL,
  createInitialStorageState,
  normalizeStorageState,
  getStorageCapacity,
  createStorageUpgradeInfo,
  upgradeStorage
}
