const BOOSTER_CONFIG = {
  seal: {
    id: 'seal',
    name: '清空卡槽',
    shortName: '清空',
    cost: 160,
    effect: '清空当前备料卡槽'
  },
  hint: {
    id: 'hint',
    name: '订单提示',
    shortName: '提示',
    cost: 60,
    effect: '提示当前最应该收集的原料'
  },
  stash: {
    id: 'stash',
    name: '冷藏暂存',
    shortName: '冷藏',
    cost: 100,
    effect: '移除卡槽中最后一个原料'
  },
  addTime: {
    id: 'addTime',
    name: '加时糖浆',
    shortName: '加时',
    cost: 120,
    seconds: 10,
    effect: '当前顾客耐心时间增加10秒'
  }
}

const BOOSTER_LIST = [
  BOOSTER_CONFIG.seal,
  BOOSTER_CONFIG.hint,
  BOOSTER_CONFIG.stash,
  BOOSTER_CONFIG.addTime
]

function getBoosterConfig(type) {
  return BOOSTER_CONFIG[type] || null
}

function canAffordBooster(gold, type) {
  const booster = getBoosterConfig(type)
  return Boolean(booster && Number(gold || 0) >= booster.cost)
}

function purchaseBooster(gold, type) {
  const booster = getBoosterConfig(type)
  const currentGold = Number(gold || 0)

  if (!booster) {
    return {
      ok: false,
      gold: currentGold,
      reason: 'unknown'
    }
  }

  if (currentGold < booster.cost) {
    return {
      ok: false,
      gold: currentGold,
      booster,
      reason: 'not_enough_gold'
    }
  }

  return {
    ok: true,
    gold: currentGold - booster.cost,
    booster
  }
}

module.exports = {
  BOOSTER_CONFIG,
  BOOSTER_LIST,
  getBoosterConfig,
  canAffordBooster,
  purchaseBooster
}
