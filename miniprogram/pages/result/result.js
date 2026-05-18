const {
  unlockRecipesForLevel
} = require('../../utils/recipes')
const {
  saveGlobalPlayerState
} = require('../../utils/player-state')

Page({
  data: {
    status: 'win',
    level: 1,
    rewardGold: 0,
    reason: '卡槽满了',
    star: 3,
    starText: '★★★',
    served: 0,
    bestCombo: 0,
    unlockedRecipes: []
  },

  onLoad(options) {
    const star = Number(options.star || 0)
    const safeStar = Math.max(0, Math.min(3, star))

    const level = Number(options.level || 1)
    const unlockedRecipes = this.unlockNextLevelRecipes(options.status || 'win', level)

    this.setData({
      status: options.status || 'win',
      level,
      rewardGold: Number(options.gold || 0),
      reason: options.reason ? decodeURIComponent(options.reason) : '操作失误',
      star: safeStar,
      starText: `${'★'.repeat(safeStar)}${'☆'.repeat(3 - safeStar)}`,
      served: Number(options.served || 0),
      bestCombo: Number(options.bestCombo || 0),
      unlockedRecipes
    })
  },

  unlockNextLevelRecipes(status, level) {
    if (status !== 'win') return []

    const app = getApp()
    const result = unlockRecipesForLevel(app.globalData.recipes, level + 1)
    app.globalData.recipes = result.recipeState
    app.globalData.highestLevel = Math.max(Number(app.globalData.highestLevel || 1), level + 1)
    saveGlobalPlayerState(app.globalData)

    return result.unlocked.map(recipe => recipe.name)
  },

  onNextLevel() {
    const nextLevel = this.data.level + 1
    wx.redirectTo({
      url: `/pages/game/game?level=${nextLevel}&mode=level`
    })
  },

  onDoubleReward() {
    wx.showToast({
      title: '广告能力暂未接入',
      icon: 'none'
    })
  },

  onRevive() {
    wx.showToast({
      title: '广告复活功能预留中',
      icon: 'none'
    })
  },

  onUseProp() {
    wx.showToast({
      title: '道具补救功能预留中',
      icon: 'none'
    })
  },

  onRetry() {
    wx.redirectTo({
      url: `/pages/game/game?level=${this.data.level}&mode=level`
    })
  },

  onBackHome() {
    wx.reLaunch({
      url: '/pages/home/home'
    })
  }
})
