const {
  BOOSTER_LIST,
  purchaseBooster
} = require('../../utils/boosters')
const {
  createRecipeShopList,
  upgradeRecipe
} = require('../../utils/recipes')
const {
  createStorageUpgradeInfo,
  upgradeStorage
} = require('../../utils/storage')
const {
  saveGlobalPlayerState
} = require('../../utils/player-state')

Page({
  data: {
    gold: 0,
    boosters: [],
    recipes: [],
    storageInfo: null,
    guide: {
      show: false,
      text: '',
      targetArea: ''
    },
    toast: {
      show: false,
      text: ''
    }
  },

  onShow() {
    this.syncShopData()
    this.initShopGuide()
  },

  syncShopData() {
    const app = getApp()
    const inventory = app.globalData.boosterInventory || {}

    this.setData({
      gold: app.globalData.gold,
      boosters: BOOSTER_LIST.map(item => ({
        ...item,
        owned: Number(inventory[item.id] || 0)
      })),
      recipes: createRecipeShopList(app.globalData.recipes),
      storageInfo: createStorageUpgradeInfo(app.globalData.storage)
    })
  },

  initShopGuide() {
    const app = getApp()
    const guideState = app.globalData.guide || {}
    if (guideState.shopDone) return

    this.setData({
      guide: {
        show: true,
        text: '这里是成长入口。优先升级常用配方，售价和顾客耐心都会提高；金币富余时再补冰柜容量和常用道具。',
        targetArea: 'recipe'
      }
    })
  },

  hideGuide() {
    const app = getApp()
    app.globalData.guide = {
      ...(app.globalData.guide || {}),
      shopDone: true
    }
    saveGlobalPlayerState(app.globalData)
    this.setData({
      guide: {
        show: false,
        text: '',
        targetArea: ''
      }
    })
  },

  onBack() {
    wx.navigateBack({
      fail: () => {
        wx.reLaunch({ url: '/pages/home/home' })
      }
    })
  },

  onBuyBooster(e) {
    const type = e.currentTarget.dataset.type
    const app = getApp()
    const result = purchaseBooster(app.globalData.gold, type)

    if (!result.ok) {
      this.showToast(result.reason === 'not_enough_gold' ? '金币不足' : '道具不存在')
      return
    }

    const inventory = app.globalData.boosterInventory || {}
    app.globalData.gold = result.gold
    app.globalData.boosterInventory = {
      ...inventory,
      [type]: Number(inventory[type] || 0) + 1
    }
    saveGlobalPlayerState(app.globalData)

    this.syncShopData()
    this.showToast(`${result.booster.name} 已购买`)
  },

  onUpgradeRecipe(e) {
    const recipeId = e.currentTarget.dataset.id
    const app = getApp()
    const result = upgradeRecipe(app.globalData.recipes, app.globalData.gold, recipeId)

    if (!result.ok) {
      const textMap = {
        locked: '配方尚未解锁',
        max_level: '配方已满级',
        not_enough_gold: '金币不足'
      }
      this.showToast(textMap[result.reason] || '暂时无法升级')
      return
    }

    app.globalData.gold = result.gold
    app.globalData.recipes = result.recipeState
    saveGlobalPlayerState(app.globalData)
    this.syncShopData()
    this.showToast(`${result.recipe.name} 升到 Lv.${result.recipe.recipeLevel}`)
  },

  onUpgradeStorage() {
    const app = getApp()
    const result = upgradeStorage(app.globalData.storage, app.globalData.gold)

    if (!result.ok) {
      this.showToast(result.reason === 'max_level' ? '冰柜已满级' : '金币不足')
      return
    }

    app.globalData.gold = result.gold
    app.globalData.storage = result.storageState
    saveGlobalPlayerState(app.globalData)
    this.syncShopData()
    this.showToast(`冰柜容量提升到 ${result.storageState.level} 格`)
  },

  showToast(text) {
    this.setData({
      toast: {
        show: true,
        text
      }
    })

    clearTimeout(this.toastTimer)
    this.toastTimer = setTimeout(() => {
      this.setData({
        toast: {
          show: false,
          text: ''
        }
      })
    }, 1400)
  },

  onUnload() {
    clearTimeout(this.toastTimer)
  }
})
