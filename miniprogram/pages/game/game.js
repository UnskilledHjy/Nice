const {
  TRAY_SIZE,
  INGREDIENT_META,
  createLevelData,
  createDailyChallengeData,
  calculateStarRating,
  fillTrayToFixedSize,
  markBlockedIngredients
} = require('../../utils/levels')
const {
  calculateCustomerReward
} = require('../../utils/economy')
const {
  BOOSTER_LIST,
  purchaseBooster
} = require('../../utils/boosters')
const {
  getStorageCapacity
} = require('../../utils/storage')
const {
  saveGlobalPlayerState
} = require('../../utils/player-state')
const {
  getAvailableDrinkIngredients,
  getUnlockedDrinkRecipes,
  isRecipeMatch,
  createCustomerOrder
} = require('../../utils/drink-orders')
const {
  DAY_CONFIG,
  createEmptyStock,
  normalizeStock,
  getStockTypeFromPrepType,
  addStock,
  addStockBatch,
  consumeStockForTypes,
  createStockList,
  checkMissingIngredients,
  getRestockPlan,
  temporaryRestock,
  createDailyStats,
  recordOrderRevenue,
  recordRestockCost,
  recordSkippedCustomer,
  createDailySettlement,
  generateDailyForecast,
  getCollectTargetsFromForecast,
  generateCollectBoard,
  selectCollectTile,
  resolveCollectSelection
} = require('../../utils/day-cycle')

Page({
  data: {
    level: 1,
    mode: 'level',
    playMode: 'day',
    dayPhase: 'ready',
    dayTimeLeft: 180,
    dayTimeText: '03:00',
    prepTimeLeft: 55,
    prepTimeText: '00:55',
    stock: createEmptyStock(),
    stockList: [],
    prepCollectedText: '',
    daySummary: null,
    dailyStats: createDailyStats(),
    dailyForecast: {
      hotRecipes: [],
      recommendedIngredients: []
    },
    shortagePanel: {
      show: false,
      missingItems: [],
      purchaseOffer: null
    },
    gold: 1280,
    rewardGold: 0,
    tempPurchaseGold: 0,

    target: '',
    levelType: '',
    targetCount: 1,
    completedCount: 0,
    timeLimit: 120,
    timeLeft: 120,
    timeText: '02:00',
    timerClass: '',

    customers: [],
    currentCustomerIndex: 0,
    currentCustomer: null,
    nextCustomer: null,
    comboCount: 0,
    bestCombo: 0,
    serviceStreak: 0,
    bestServiceStreak: 0,
    propUsedCount: 0,
    comboBannerText: '',
    lastRewardText: '',
    boosters: BOOSTER_LIST,
    availableIngredients: [],
    selectedIngredients: [],
    orderRecipes: [],
    orderIndex: 0,
    missedCustomerCount: 0,
    maxMissedCustomers: 3,
    feedbackText: '',
    feedbackClass: '',

    ingredients: [],
    tray: fillTrayToFixedSize([]),
    trayWarningText: '',
    trayStatusClass: '',
    coldStorage: [],
    coldStorageSlots: [],
    coldStorageCapacity: 1,
    sealUsed: false,
    collectBoard: [],
    selectedTiles: [],
    collectTargets: [],
    collectedThisRun: {},
    collectedThisRunList: [],
    collectAnimating: false,

    isBusy: false,
    gameOver: false,
    showPauseDialog: false,
    boardStateClass: '',

    toast: {
      show: false,
      text: ''
    },

    guide: {
      show: false,
      text: '',
      step: 0,
      key: '',
      targetType: '',
      targetIds: [],
      targetArea: '',
      lockOthers: false
    }
  },

  onLoad(options) {
    const playMode = options.playMode || 'day'
    if (playMode === 'classic') return this.onLoadClassic(options)
    if (playMode === 'order') return this.onLoadOrderMode(options)
    return this.onLoadDayMode(options)
  },

  onLoadClassic(options) {
    const app = getApp()
    const level = Number(options.level || 1)
    const mode = options.mode || 'level'
    const levelData = mode === 'daily' ? createDailyChallengeData() : createLevelData(level, app.globalData.recipes)
    const customers = this.prepareCustomers(levelData.customers || [])
    const firstCustomer = customers[0] || null
    const firstTimer = firstCustomer ? firstCustomer.patienceLeft : levelData.timeLimit
    const firstTimerLimit = firstCustomer ? firstCustomer.patienceLimit : levelData.timeLimit
    const ingredients = this.prepareBoardIngredients(levelData.ingredients.map(item => ({
      ...item,
      ...INGREDIENT_META[item.type],
      active: false,
      clicking: false
    })))

    this.setData({
      level: levelData.level || level,
      mode,
      gold: app.globalData.gold,
      target: levelData.target,
      levelType: levelData.levelType,
      targetCount: levelData.targetCount,
      completedCount: 0,
      timeLimit: firstTimerLimit,
      timeLeft: firstTimer,
      timeText: this.formatTime(firstTimer),
      timerClass: this.getTimerClass(firstTimer, firstTimerLimit),
      customers,
      currentCustomerIndex: 0,
      currentCustomer: firstCustomer,
      nextCustomer: customers[1] || null,
      comboCount: 0,
      bestCombo: 0,
      serviceStreak: 0,
      bestServiceStreak: 0,
      propUsedCount: 0,
      comboBannerText: '',
      lastRewardText: '',
      boosters: BOOSTER_LIST,
      rewardGold: 0,
      ingredients,
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      coldStorage: [],
      coldStorageCapacity: getStorageCapacity(app.globalData.storage),
      coldStorageSlots: this.fillStorageSlots([], getStorageCapacity(app.globalData.storage)),
      sealUsed: false,
      isBusy: false,
      gameOver: false,
      boardStateClass: ''
    })

    this.initGuide(level, levelData.guideStep)
    this.startCountdown()
  },

  onLoadOrderMode(options) {
    const app = getApp()
    const level = Number(options.level || 1)
    const mode = options.mode || 'level'
    const recipes = getUnlockedDrinkRecipes(level)
    const targetCount = mode === 'daily'
      ? 6
      : Math.min(8, Math.max(3, 3 + Math.floor(level / 2)))
    const customer = this.decorateOrderCustomer(createCustomerOrder({
      level,
      orderIndex: 0,
      recipes
    }))

    this.setData({
      playMode: 'order',
      level,
      mode,
      gold: app.globalData.gold,
      target: '完成顾客订单',
      levelType: mode === 'daily' ? '每日挑战' : '营业目标',
      targetCount,
      completedCount: 0,
      timeLimit: customer.patienceLimit,
      timeLeft: customer.patienceLeft,
      timeText: this.formatTime(customer.patienceLeft),
      timerClass: this.getTimerClass(customer.patienceLeft, customer.patienceLimit),
      customers: [customer],
      currentCustomerIndex: 0,
      currentCustomer: customer,
      nextCustomer: null,
      comboCount: 0,
      bestCombo: 0,
      serviceStreak: 0,
      bestServiceStreak: 0,
      propUsedCount: 0,
      comboBannerText: '',
      lastRewardText: '',
      boosters: BOOSTER_LIST,
      rewardGold: 0,
      availableIngredients: this.createIngredientButtons([]),
      selectedIngredients: [],
      orderRecipes: recipes,
      orderIndex: 0,
      missedCustomerCount: 0,
      maxMissedCustomers: 3,
      feedbackText: '按顾客订单选择原料，确认无误后点击制作',
      feedbackClass: 'neutral',
      ingredients: [],
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      coldStorage: [],
      coldStorageCapacity: getStorageCapacity(app.globalData.storage),
      coldStorageSlots: this.fillStorageSlots([], getStorageCapacity(app.globalData.storage)),
      sealUsed: false,
      isBusy: false,
      gameOver: false,
      boardStateClass: '',
      guide: this.getEmptyGuide()
    })

    this.startCountdown()
  },

  onLoadDayMode(options) {
    const app = getApp()
    const level = Number(options.level || 1)
    const mode = options.mode || 'level'
    const levelData = mode === 'daily' ? createDailyChallengeData() : createLevelData(level, app.globalData.recipes)
    const ingredients = this.prepareBoardIngredients(levelData.ingredients.map(item => ({
      ...item,
      ...INGREDIENT_META[item.type],
      active: false,
      clicking: false
    })))
    const stock = this.getStoredInventory()
    const recipes = getUnlockedDrinkRecipes(level)
    const targetCount = mode === 'daily'
      ? 6
      : Math.min(8, Math.max(3, 3 + Math.floor(level / 2)))

    this.setData({
      playMode: 'day',
      dayPhase: 'prep',
      level: levelData.level || level,
      mode,
      gold: app.globalData.gold,
      target: '经营奶茶店',
      levelType: mode === 'daily' ? '每日挑战' : '营业日',
      targetCount,
      completedCount: 0,
      timeLimit: DAY_CONFIG.totalSeconds,
      timeLeft: DAY_CONFIG.totalSeconds,
      timeText: this.formatTime(DAY_CONFIG.totalSeconds),
      timerClass: '',
      dayTimeLeft: DAY_CONFIG.totalSeconds,
      dayTimeText: this.formatTime(DAY_CONFIG.totalSeconds),
      prepTimeLeft: DAY_CONFIG.prepSeconds,
      prepTimeText: this.formatTime(DAY_CONFIG.prepSeconds),
      customers: [],
      currentCustomerIndex: 0,
      currentCustomer: null,
      nextCustomer: null,
      comboCount: 0,
      bestCombo: 0,
      serviceStreak: 0,
      bestServiceStreak: 0,
      propUsedCount: 0,
      comboBannerText: '',
      lastRewardText: '',
      boosters: BOOSTER_LIST,
      rewardGold: 0,
      tempPurchaseGold: 0,
      dailyStats: createDailyStats(),
      stock,
      stockList: createStockList(stock),
      prepCollectedText: '今天已补充基础材料',
      daySummary: null,
      availableIngredients: this.createIngredientButtons([], stock),
      selectedIngredients: [],
      orderRecipes: recipes,
      orderIndex: 0,
      missedCustomerCount: 0,
      maxMissedCustomers: DAY_CONFIG.maxMissedCustomers,
      feedbackText: '可以直接营业，也可以先去备货',
      feedbackClass: 'neutral',
      ingredients,
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      coldStorage: [],
      coldStorageCapacity: getStorageCapacity(app.globalData.storage),
      coldStorageSlots: this.fillStorageSlots([], getStorageCapacity(app.globalData.storage)),
      sealUsed: false,
      isBusy: false,
      gameOver: false,
      boardStateClass: '',
      guide: this.getEmptyGuide()
    })

    const readyStock = this.saveInventory(addStockBatch(stock, DAY_CONFIG.baseStock))
    const dailyForecast = generateDailyForecast(recipes, readyStock)
    this.setData({
      dayPhase: 'ready',
      target: '经营奶茶店',
      levelType: mode === 'daily' ? '每日挑战' : '营业日',
      stock: readyStock,
      stockList: createStockList(readyStock),
      dailyForecast,
      prepCollectedText: '今天已补充基础材料：茶底 +5、牛奶 +5',
      feedbackText: '可以直接营业，也可以先去备货',
      feedbackClass: 'neutral',
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([], readyStock),
      shortagePanel: this.getEmptyShortagePanel(),
      ingredients: [],
      tray: fillTrayToFixedSize([])
    })
  },

  decorateOrderCustomer(customer) {
    if (!customer) return null
    const patienceLimit = Math.max(1, Number(customer.patienceLimit || 1))
    const patienceLeft = Math.max(0, Number(customer.patienceLeft || 0))
    const patiencePercent = Math.max(0, Math.min(100, Math.round((patienceLeft / patienceLimit) * 100)))

    return {
      ...customer,
      patienceLimit,
      patienceLeft,
      patienceText: this.formatTime(patienceLeft),
      patienceClass: this.getTimerClass(patienceLeft, patienceLimit),
      patiencePercent,
      patienceStyle: `width:${patiencePercent}%;`,
      mistakeText: `${Number(customer.errorCount || 0)} / ${Number(customer.maxMistakes || 2)}`
    }
  },

  getEmptyShortagePanel() {
    return {
      show: false,
      missingItems: [],
      purchaseOffer: null
    }
  },

  getStoredInventory() {
    const app = getApp()
    return normalizeStock(app.globalData && app.globalData.inventory)
  },

  saveInventory(stock) {
    const app = getApp()
    const inventory = normalizeStock(stock)
    app.globalData.inventory = inventory
    saveGlobalPlayerState(app.globalData)
    return inventory
  },

  createReadyStockFromInventory() {
    return addStockBatch(this.getStoredInventory(), DAY_CONFIG.baseStock)
  },

  resetDailyCounters() {
    return {
      completedCount: 0,
      rewardGold: 0,
      tempPurchaseGold: 0,
      dailyStats: createDailyStats(),
      daySummary: null,
      serviceStreak: 0,
      bestServiceStreak: 0,
      comboCount: 0,
      bestCombo: 0,
      missedCustomerCount: 0,
      orderIndex: 0,
      customers: [],
      currentCustomerIndex: 0,
      currentCustomer: null,
      nextCustomer: null,
      selectedIngredients: [],
      collectBoard: [],
      selectedTiles: [],
      collectTargets: [],
      collectedThisRun: {},
      collectedThisRunList: [],
      collectAnimating: false,
      comboBannerText: '',
      lastRewardText: '',
      shortagePanel: this.getEmptyShortagePanel(),
      dailyForecast: {
        hotRecipes: [],
        recommendedIngredients: []
      }
    }
  },

  createPrepIngredients() {
    const app = getApp()
    const levelData = this.data.mode === 'daily'
      ? createDailyChallengeData()
      : createLevelData(this.data.level, app.globalData.recipes)

    return this.prepareBoardIngredients(levelData.ingredients.map(item => ({
      ...item,
      ...INGREDIENT_META[item.type],
      active: false,
      clicking: false
    })))
  },

  createIngredientButtons(selectedIngredients, stockOverride) {
    const stock = normalizeStock(stockOverride || this.data.stock)
    const selectedCounter = (selectedIngredients || []).reduce((result, item) => {
      result[item.type] = (result[item.type] || 0) + 1
      return result
    }, {})

    return getAvailableDrinkIngredients().map(item => ({
      ...item,
      selectedCount: selectedCounter[item.type] || 0,
      stockCount: stock[item.type] || 0,
      disabled: this.data.playMode === 'day' && this.data.dayPhase === 'service' && (stock[item.type] || 0) <= 0
    }))
  },

  createCollectedRunList(collected) {
    const current = normalizeStock(collected)
    return createStockList(current).filter(item => item.count > 0)
  },

  createCollectRun() {
    const collectTargets = getCollectTargetsFromForecast(this.data.dailyForecast)
    return {
      collectTargets,
      collectBoard: generateCollectBoard({
        collectTargets,
        size: DAY_CONFIG.collectBoardSize
      }),
      selectedTiles: [],
      collectedThisRun: createEmptyStock(),
      collectedThisRunList: []
    }
  },

  updateCollectInventory(type, reward) {
    const nextStock = this.saveInventory(addStock(this.data.stock, type, reward))
    const collectedThisRun = addStock(this.data.collectedThisRun, type, reward)

    this.setData({
      stock: nextStock,
      stockList: createStockList(nextStock),
      collectedThisRun,
      collectedThisRunList: this.createCollectedRunList(collectedThisRun)
    })
  },

  onSelectDrinkIngredient(e) {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return

    const type = e.currentTarget.dataset.type
    const ingredient = getAvailableDrinkIngredients().find(item => item.type === type)
    if (!ingredient) return
    if (this.data.playMode === 'day' && this.data.dayPhase !== 'service') return

    const selectedCount = this.data.selectedIngredients.filter(item => item.type === type).length
    const stockCount = Number(this.data.stock && this.data.stock[type] || 0)
    if (this.data.playMode === 'day' && selectedCount >= stockCount) {
      this.showToast(`${ingredient.label} 库存不足`)
      this.setData({
        feedbackText: `${ingredient.label} 库存不足，去备货或临时采购后再制作`,
        feedbackClass: 'error'
      })
      return
    }

    if (this.data.selectedIngredients.length >= 6) {
      this.showToast('制作区放不下了，先制作或清空')
      return
    }

    const selectedIngredients = [
      ...this.data.selectedIngredients,
      {
        ...ingredient,
        selectId: `${Date.now()}_${this.data.selectedIngredients.length}`
      }
    ]

    this.setData({
      selectedIngredients,
      availableIngredients: this.createIngredientButtons(selectedIngredients),
      feedbackText: `${ingredient.label} 已加入制作区`,
      feedbackClass: 'neutral'
    })
  },

  onRemoveSelectedIngredient(e) {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return

    const index = Number(e.currentTarget.dataset.index)
    if (!Number.isFinite(index)) return

    const selectedIngredients = this.data.selectedIngredients.filter((_, itemIndex) => itemIndex !== index)
    this.setData({
      selectedIngredients,
      availableIngredients: this.createIngredientButtons(selectedIngredients),
      feedbackText: selectedIngredients.length ? '已移除一个原料' : '制作区已清空',
      feedbackClass: 'neutral'
    })
  },

  onClearDrinkSelection() {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return

    this.setData({
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([]),
      shortagePanel: this.getEmptyShortagePanel(),
      feedbackText: '制作区已清空，可以重新选择原料',
      feedbackClass: 'neutral'
    })
  },

  onMakeDrink() {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return
    if (this.data.playMode === 'day' && this.data.dayPhase !== 'service') return
    const customer = this.data.currentCustomer
    if (!customer) return

    if (this.data.playMode === 'day') {
      const missingItems = checkMissingIngredients(customer.recipe, this.data.stock)
      if (missingItems.length) {
        this.showShortageForCustomer(customer, missingItems)
        return
      }
    }

    if (!this.data.selectedIngredients.length) {
      this.showToast('先选择原料，再点击制作')
      return
    }

    const selectedTypes = this.data.selectedIngredients.map(item => item.type)
    if (isRecipeMatch(customer.recipe, selectedTypes)) {
      this.completeDrinkOrder(customer)
      return
    }

    this.failDrinkOrderAttempt(customer)
  },

  completeDrinkOrder(customer) {
    let nextStock = this.data.stock
    if (this.data.playMode === 'day') {
      const consumeResult = consumeStockForTypes(this.data.stock, customer.recipe.ingredients)
      if (!consumeResult.ok) {
        this.showShortageForCustomer(customer, checkMissingIngredients(customer.recipe, this.data.stock))
        return
      }
      nextStock = consumeResult.stock
    }

    const nextServiceStreak = this.data.serviceStreak + 1
    const rewardResult = calculateCustomerReward(customer, nextServiceStreak)
    const earnedGold = rewardResult.total
    const nextGold = this.data.gold + earnedGold
    const nextDailyStats = recordOrderRevenue(this.data.dailyStats, earnedGold, nextServiceStreak)
    const completedCount = nextDailyStats.completedOrders
    const app = getApp()

    app.globalData.gold = nextGold
    if (this.data.playMode === 'day') {
      app.globalData.inventory = normalizeStock(nextStock)
    }
    saveGlobalPlayerState(app.globalData)

    this.setData({
      gold: nextGold,
      rewardGold: nextDailyStats.grossRevenue,
      dailyStats: nextDailyStats,
      completedCount,
      serviceStreak: nextServiceStreak,
      bestServiceStreak: nextDailyStats.maxCombo,
      bestCombo: nextDailyStats.maxCombo,
      selectedIngredients: [],
      stock: nextStock,
      stockList: createStockList(nextStock),
      availableIngredients: this.createIngredientButtons([], nextStock),
      lastRewardText: `+${earnedGold} 金币`,
      comboBannerText: `连击 x${nextServiceStreak}`,
      feedbackText: `${customer.drinkName} 制作成功，顾客满意离开`,
      feedbackClass: 'success'
    }, () => {
      this.showToast(`${customer.drinkName} +${earnedGold} 金币`)
      this.checkWin()
      if (!this.data.gameOver) {
        setTimeout(() => {
          this.createNextDrinkCustomer('下一位顾客来了')
        }, 550)
      }
    })
  },

  failDrinkOrderAttempt(customer) {
    const nextErrorCount = Number(customer.errorCount || 0) + 1
    const nextPatience = Math.max(0, Number(customer.patienceLeft || 0) - 12)
    const updatedCustomer = this.decorateOrderCustomer({
      ...customer,
      errorCount: nextErrorCount,
      patienceLeft: nextPatience
    })

    this.setData({
      currentCustomer: updatedCustomer,
      timeLeft: updatedCustomer.patienceLeft,
      timeText: updatedCustomer.patienceText,
      timerClass: updatedCustomer.patienceClass,
      serviceStreak: 0,
      comboBannerText: '',
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([]),
      feedbackText: nextErrorCount >= customer.maxMistakes
        ? `${customer.name} 失去耐心离开了`
        : '配方不对，顾客耐心下降',
      feedbackClass: 'error'
    }, () => {
      if (nextErrorCount >= customer.maxMistakes || nextPatience <= 0) {
        this.showToast(`${customer.name} 离开了`)
        setTimeout(() => {
          this.skipDrinkCustomer('顾客离开，未获得金币')
        }, 550)
        return
      }

      this.showToast('配方不对，请重新制作')
    })
  },

  showShortageForCustomer(customer, missingItems) {
    const purchaseOffer = getRestockPlan(missingItems)
    const missingText = missingItems
      .map(item => `${item.label}不足`)
      .join('、')

    this.setData({
      shortagePanel: {
        show: true,
        missingItems,
        purchaseOffer
      },
      feedbackText: `${missingText}，无法制作${customer.drinkName}`,
      feedbackClass: 'error',
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([], this.data.stock),
      serviceStreak: 0,
      comboBannerText: ''
    })
    this.showToast(`${missingText}，可以采购或跳过顾客`)
  },

  onPurchaseMissingMaterial() {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'service') return
    const customer = this.data.currentCustomer
    if (!customer) return

    const missingItems = checkMissingIngredients(customer.recipe, this.data.stock)
    const restockPlan = getRestockPlan(missingItems)
    if (!restockPlan) {
      this.setData({ shortagePanel: this.getEmptyShortagePanel() })
      this.showToast('当前不缺材料')
      return
    }

    if (this.data.gold < restockPlan.cost) {
      this.setData({
        feedbackText: `金币不足，无法临时采购${restockPlan.detailText}`,
        feedbackClass: 'error'
      })
      this.showToast('金币不足，无法采购')
      return
    }

    const nextGold = this.data.gold - restockPlan.cost
    const nextStock = temporaryRestock(this.data.stock, restockPlan)
    const nextDailyStats = recordRestockCost(this.data.dailyStats, restockPlan.cost)
    const app = getApp()
    app.globalData.gold = nextGold
    app.globalData.inventory = normalizeStock(nextStock)
    saveGlobalPlayerState(app.globalData)

    const nextMissing = checkMissingIngredients(customer.recipe, nextStock)
    this.setData({
      gold: nextGold,
      tempPurchaseGold: nextDailyStats.restockCost,
      dailyStats: nextDailyStats,
      stock: nextStock,
      stockList: createStockList(nextStock),
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([], nextStock),
      shortagePanel: nextMissing.length
        ? {
          show: true,
          missingItems: nextMissing,
          purchaseOffer: getRestockPlan(nextMissing)
        }
        : this.getEmptyShortagePanel(),
      feedbackText: `临时采购 ${restockPlan.detailText}，花费 ${restockPlan.cost} 金币`,
      feedbackClass: 'success'
    })
    this.showToast(`临时采购成功：${restockPlan.detailText}`)
  },

  onSkipCurrentCustomer() {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'service') return
    const customer = this.data.currentCustomer
    if (!customer) return
    this.setData({
      shortagePanel: this.getEmptyShortagePanel(),
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([], this.data.stock),
      serviceStreak: 0,
      comboBannerText: ''
    }, () => {
      this.skipDrinkCustomer(`已跳过${customer.name}，未获得金币`)
    })
  },

  skipDrinkCustomer(reason) {
    const nextDailyStats = recordSkippedCustomer(this.data.dailyStats)
    const missedCustomerCount = nextDailyStats.skippedCustomers
    if (missedCustomerCount >= this.data.maxMissedCustomers) {
      this.setData({
        missedCustomerCount,
        dailyStats: nextDailyStats
      })
      this.triggerFail('离开的顾客太多，营业失败')
      return
    }

    this.setData({
      missedCustomerCount,
      dailyStats: nextDailyStats,
      serviceStreak: 0,
      comboBannerText: '',
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([]),
      shortagePanel: this.getEmptyShortagePanel(),
      feedbackText: reason || '顾客离开，未获得金币',
      feedbackClass: 'error'
    }, () => {
      if (this.data.playMode === 'day' && this.data.dayTimeLeft <= 0) {
        this.finishDay('今日营业时间结束')
        return
      }
      this.createNextDrinkCustomer(reason || '下一位顾客来了')
    })
  },

  createNextDrinkCustomer(feedbackText) {
    if (this.data.gameOver) return
    const orderIndex = this.data.orderIndex + 1
    const customer = this.decorateOrderCustomer(createCustomerOrder({
      level: this.data.level,
      orderIndex,
      recipes: this.data.orderRecipes,
      hotRecipes: this.data.dailyForecast.hotRecipes,
      stock: this.data.stock
    }))

    this.setData({
      orderIndex,
      customers: [...this.data.customers, customer],
      currentCustomerIndex: orderIndex,
      currentCustomer: customer,
      nextCustomer: null,
      timeLimit: customer.patienceLimit,
      timeLeft: customer.patienceLeft,
      timeText: customer.patienceText,
      timerClass: customer.patienceClass,
      shortagePanel: this.getEmptyShortagePanel(),
      feedbackText: feedbackText || '下一位顾客来了',
      feedbackClass: 'neutral',
      lastRewardText: ''
    })
  },

  handleOrderTimeout(customer) {
    if (this.data.gameOver) return
    this.setData({
      feedbackText: `${customer.name} 等太久离开了`,
      feedbackClass: 'error',
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([])
    }, () => {
      this.skipDrinkCustomer('顾客离开，未获得金币')
    })
  },

  onSelectCollectTile(e) {
    if (this.data.isBusy || this.data.collectAnimating || this.data.gameOver || this.data.showPauseDialog) return
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'prep') return

    const index = Number(e.currentTarget.dataset.index)
    const selectedResult = selectCollectTile(this.data.collectBoard, this.data.selectedTiles, index)

    if (selectedResult.selectedTiles.length < 3) {
      this.setData({
        collectBoard: selectedResult.board,
        selectedTiles: selectedResult.selectedTiles,
        feedbackText: `已选择 ${selectedResult.selectedTiles.length} / 3`,
        feedbackClass: 'neutral'
      })
      return
    }

    const result = resolveCollectSelection(
      selectedResult.board,
      selectedResult.selectedTiles,
      this.data.collectTargets
    )

    if (result.status === 'error') {
      this.setData({
        collectBoard: result.board,
        selectedTiles: [],
        feedbackText: '材料不相同，已清空选择',
        feedbackClass: 'error',
        collectAnimating: true,
        isBusy: true
      })
      this.showToast('需要选择 3 个相同材料')
      setTimeout(() => {
        this.setData({
          collectBoard: result.resetBoard,
          collectAnimating: false,
          isBusy: false
        })
      }, 220)
      return
    }

    if (result.status !== 'success') return

    const nextStock = this.saveInventory(addStock(this.data.stock, result.type, result.reward))
    const collectedThisRun = addStock(this.data.collectedThisRun, result.type, result.reward)
    const stockMeta = createStockList(nextStock).find(item => item.type === result.type)
    const materialName = stockMeta ? stockMeta.label : result.type
    const bonusText = result.isTarget ? '目标奖励 +2' : '普通收集'

    this.setData({
      collectBoard: result.board,
      selectedTiles: [],
      stock: nextStock,
      stockList: createStockList(nextStock),
      collectedThisRun,
      collectedThisRunList: this.createCollectedRunList(collectedThisRun),
      prepCollectedText: `${materialName} +${result.reward}，${bonusText}`,
      feedbackText: `收集成功：${materialName} +${result.reward}`,
      feedbackClass: 'success',
      collectAnimating: true,
      isBusy: true
    })

    setTimeout(() => {
      this.setData({
        collectBoard: result.refilledBoard
      })
    }, 200)

    setTimeout(() => {
      this.setData({
        collectBoard: result.resetBoard,
        collectAnimating: false,
        isBusy: false
      })
    }, 420)

    this.showToast(`${materialName} +${result.reward}`)
  },

  finishCollectRun(reason) {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'prep') return
    const summaryText = this.data.collectedThisRunList.length
      ? this.data.collectedThisRunList.map(item => `${item.label}+${item.count}`).join('、')
      : '本次暂无收集'
    const safeReason = typeof reason === 'string' ? reason : '备货结束'
    this.returnToReadyAfterStocking(`${safeReason}，${summaryText}`)
  },

  onGoStocking() {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'ready' || this.data.gameOver) return
    const collectRun = this.createCollectRun()
    this.setData({
      dayPhase: 'prep',
      prepTimeLeft: DAY_CONFIG.prepSeconds,
      prepTimeText: this.formatTime(DAY_CONFIG.prepSeconds),
      ...collectRun,
      ingredients: [],
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      feedbackClass: 'neutral',
      shortagePanel: this.getEmptyShortagePanel(),
      prepCollectedText: '点击 3 个相同材料即可收集',
      feedbackText: '备货开始：优先收集目标材料'
    })
    this.startCountdown()
  },

  returnToReadyAfterStocking(feedbackText) {
    clearInterval(this.countdownTimer)
    const collectedSummaryText = this.data.collectedThisRunList.length
      ? this.data.collectedThisRunList.map(item => `${item.label}+${item.count}`).join('、')
      : '本次暂无收集'
    const finalFeedbackText = `${feedbackText || '备货结束'}：${collectedSummaryText}`
    this.setData({
      dayPhase: 'ready',
      ingredients: [],
      tray: fillTrayToFixedSize([]),
      collectBoard: [],
      selectedTiles: [],
      collectTargets: [],
      trayWarningText: '',
      trayStatusClass: '',
      prepTimeLeft: DAY_CONFIG.prepSeconds,
      prepTimeText: this.formatTime(DAY_CONFIG.prepSeconds),
      feedbackText: finalFeedbackText,
      feedbackClass: 'success',
      prepCollectedText: finalFeedbackText
    })
    this.showToast('备货结束')
  },

  onFinishStocking() {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'prep') return
    this.finishCollectRun('已结束备货')
  },

  startServicePhase(feedbackText) {
    if (this.data.gameOver || !['ready', 'prep'].includes(this.data.dayPhase)) return
    const customer = this.decorateOrderCustomer(createCustomerOrder({
      level: this.data.level,
      orderIndex: this.data.orderIndex,
      recipes: this.data.orderRecipes,
      hotRecipes: this.data.dailyForecast.hotRecipes,
      stock: this.data.stock
    }))

    this.setData({
      dayPhase: 'service',
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      currentCustomer: customer,
      customers: [customer],
      currentCustomerIndex: 0,
      nextCustomer: null,
      timeLimit: this.data.dayTimeLeft,
      timeLeft: this.data.dayTimeLeft,
      timeText: this.formatTime(this.data.dayTimeLeft),
      timerClass: this.getTimerClass(this.data.dayTimeLeft, DAY_CONFIG.totalSeconds),
      selectedIngredients: [],
      availableIngredients: this.createIngredientButtons([], this.data.stock),
      feedbackText: feedbackText || '开始营业，按订单制作奶茶',
      feedbackClass: 'neutral',
      shortagePanel: this.getEmptyShortagePanel(),
      comboBannerText: '',
      prepCollectedText: ''
    }, () => {
      this.startCountdown()
      this.showToast('开始营业！')
    })
  },

  onStartServiceEarly() {
    if (this.data.playMode !== 'day' || !['ready', 'prep'].includes(this.data.dayPhase)) return
    if (this.data.dayPhase === 'prep') {
      this.finishCollectRun('已结束备货')
      return
    }
    this.startServicePhase(this.data.dayPhase === 'prep'
      ? '提前开始营业，剩余时间越多越能赚钱'
      : '开始营业')
  },

  onCloseBusinessDay() {
    if (this.data.playMode !== 'day' || this.data.dayPhase !== 'service' || this.data.gameOver) return
    this.finishDay('玩家主动打烊')
  },

  finishDay(reason) {
    if (this.data.gameOver) return
    const finalStock = this.saveInventory(this.data.stock)
    const status = this.data.completedCount > 0 ? 'win' : 'fail'
    const star = calculateStarRating({
      status,
      trayCount: this.getTrayCount(),
      propUsedCount: this.data.propUsedCount,
      bestCombo: this.data.dailyStats.maxCombo
    })
    const summary = createDailySettlement(this.data.dailyStats, finalStock, {
      reason: reason || '营业结束',
      star
    })

    this.setData({
      dayPhase: 'settlement',
      gameOver: true,
      isBusy: false,
      stock: finalStock,
      stockList: createStockList(finalStock),
      rewardGold: summary.grossRevenue,
      tempPurchaseGold: summary.restockCost,
      completedCount: summary.completedOrders,
      missedCustomerCount: summary.skippedCustomers,
      bestServiceStreak: summary.maxCombo,
      bestCombo: summary.maxCombo,
      daySummary: summary,
      feedbackText: reason || '营业结束',
      feedbackClass: status === 'win' ? 'success' : 'error'
    })
    clearInterval(this.countdownTimer)
  },

  onNextBusinessDay() {
    const nextLevel = this.data.level + 1
    const recipes = getUnlockedDrinkRecipes(nextLevel)
    const targetCount = this.data.mode === 'daily'
      ? 6
      : Math.min(8, Math.max(3, 3 + Math.floor(nextLevel / 2)))
    const readyStock = this.saveInventory(this.createReadyStockFromInventory())
    const dailyForecast = generateDailyForecast(recipes, readyStock)

    this.setData({
      ...this.resetDailyCounters(),
      level: nextLevel,
      targetCount,
      orderRecipes: recipes,
      dayPhase: 'ready',
      gameOver: false,
      isBusy: false,
      showPauseDialog: false,
      dayTimeLeft: DAY_CONFIG.totalSeconds,
      dayTimeText: this.formatTime(DAY_CONFIG.totalSeconds),
      prepTimeLeft: DAY_CONFIG.prepSeconds,
      prepTimeText: this.formatTime(DAY_CONFIG.prepSeconds),
      timeLimit: DAY_CONFIG.totalSeconds,
      timeLeft: DAY_CONFIG.totalSeconds,
      timeText: this.formatTime(DAY_CONFIG.totalSeconds),
      timerClass: '',
      stock: readyStock,
      stockList: createStockList(readyStock),
      dailyForecast,
      availableIngredients: this.createIngredientButtons([], readyStock),
      ingredients: [],
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      target: '经营奶茶店',
      levelType: this.data.mode === 'daily' ? '每日挑战' : '营业日',
      prepCollectedText: '新的一天已补充基础材料：茶底 +5、牛奶 +5',
      feedbackText: '新的一天开始了，可以直接营业，也可以先去备货',
      feedbackClass: 'neutral',
      boardStateClass: ''
    })
    this.showToast('新的一天开始')
  },

  prepareCustomers(customers) {
    return customers.map(customer => {
      const patienceLimit = Math.max(1, Number(customer.patienceLimit || 45))
      const patienceLeft = Math.max(0, Number(customer.patienceLeft || patienceLimit))

      return {
        ...customer,
        basePrice: Math.max(0, Number(customer.basePrice || 80)),
        patienceLimit,
        patienceLeft,
        patienceText: this.formatTime(patienceLeft),
        patienceClass: this.getTimerClass(patienceLeft, patienceLimit),
        served: false,
        requirements: customer.requirements.map(requirement => ({
          ...requirement,
          progress: Number(requirement.progress || 0),
          progressText: `${Number(requirement.progress || 0)} / ${requirement.count}`
        }))
      }
    })
  },

  prepareBoardIngredients(ingredients) {
    return markBlockedIngredients(ingredients).map(item => ({
      ...item,
      tileStyle: this.getTileStyle(item),
      layerClass: `layer-${Math.min(item.layer, 3)}`,
      pieceClass: `ingredient-piece ${item.shapeClass || ''}`,
      hinted: Boolean(item.hinted),
      guideHighlighted: Boolean(item.guideHighlighted)
    }))
  },

  getTileStyle(item) {
    const cellSize = 32
    const leftOffset = 4
    const topOffset = 28
    const layerLift = item.layer * 6
    const left = leftOffset + item.col * cellSize
    const top = topOffset + item.row * cellSize - layerLift
    const width = item.width * cellSize
    const height = item.height * cellSize
    const zIndex = 10 + item.layer

    return `left:${left}rpx;top:${top}rpx;width:${width}rpx;height:${height}rpx;z-index:${zIndex};`
  },

  initGuide(level, step) {
    if (this.data.mode === 'daily') return

    const app = getApp()
    const guideState = app.globalData.guide || {}

    if (level === 1 && step === 1 && !guideState.level1Done) {
      this.showRequirementGuide('\u5148\u627e\u9ad8\u4eae\u76843\u4e2a\u914d\u6599\uff0c\u653e\u5165\u5361\u69fd\u5c31\u4f1a\u81ea\u52a8\u4e09\u6d88\uff0c\u5e76\u586b\u5165\u5f53\u524d\u987e\u5ba2\u7684\u8ba2\u5355\u3002')
      return
    }

    if (level === 2 && step === 1 && !guideState.level2Done) {
      const currentCustomer = this.data.currentCustomer
      const neededTypes = currentCustomer && currentCustomer.requirements
        ? currentCustomer.requirements
          .filter(requirement => requirement.progress < requirement.count)
          .map(requirement => requirement.type)
        : []
      const blockerHint = this.findBlockedRequirementHint(neededTypes)

      if (blockerHint && blockerHint.ids.length) {
        this.setGuide({
          show: true,
          key: 'level2',
          step: 1,
          text: '\u6709\u4e9b\u8ba2\u5355\u6750\u6599\u4f1a\u88ab\u4e0a\u5c42\u538b\u4f4f\u3002\u5148\u79fb\u8d70\u9ad8\u4eae\u7684\u4e0a\u5c42\u6750\u6599\uff0c\u518d\u53bb\u51d1\u5f53\u524d\u8ba2\u5355\u3002',
          targetIds: blockerHint.ids,
          targetArea: 'board'
        })
        return
      }

      this.setGuide({
        show: true,
        key: 'level2',
        step: 1,
        text: '\u4ece\u8fd9\u4e00\u5173\u5f00\u59cb\u4f1a\u8fde\u7eed\u670d\u52a1\u591a\u4f4d\u987e\u5ba2\u3002\u5148\u505a\u6700\u524d\u9762\u7684\u8ba2\u5355\uff0c\u540c\u65f6\u7559\u610f\u53f3\u4e0a\u89d2\u7684\u8010\u5fc3\u5012\u8ba1\u65f6\u3002',
        targetArea: 'order'
      })
    }
  },

  getEmptyGuide() {
    return {
      show: false,
      text: '',
      step: 0,
      key: '',
      targetType: '',
      targetIds: [],
      targetArea: '',
      lockOthers: false
    }
  },

  setGuide(guide) {
    const nextGuide = {
      ...this.getEmptyGuide(),
      ...guide,
      targetIds: guide.targetIds || []
    }

    this.setData({
      guide: nextGuide,
      ingredients: this.prepareBoardIngredients(this.applyGuideHighlights(this.data.ingredients, nextGuide))
    })
  },

  applyGuideHighlights(ingredients, guide) {
    const idMap = (guide.targetIds || []).reduce((result, id) => {
      result[Number(id)] = true
      return result
    }, {})
    let typeHighlightCount = 0

    return ingredients.map(item => {
      let guideHighlighted = false

      if (guide.show && !item.removed) {
        if (idMap[item.id]) {
          guideHighlighted = true
        } else if (guide.targetType && item.type === guide.targetType && !item.blocked && typeHighlightCount < 3) {
          typeHighlightCount += 1
          guideHighlighted = true
        }
      }

      return {
        ...item,
        guideHighlighted
      }
    })
  },

  showRequirementGuide(prefixText) {
    const customer = this.data.currentCustomer
    const requirement = customer && customer.requirements
      ? customer.requirements.find(item => item.progress < item.count)
      : null

    if (!requirement) return

    this.setGuide({
      show: true,
      key: 'level1',
      step: 1,
      text: prefixText || `\u7ee7\u7eed\u6536\u96c63\u4e2a${requirement.label}\uff0c\u8ba2\u5355\u8fdb\u5ea6\u5c31\u4f1a+1\u3002`,
      targetType: requirement.type,
      targetArea: 'board',
      lockOthers: true
    })
  },

  onBack() {
    if (this.data.gameOver) return
    wx.navigateBack({
      fail: () => {
        wx.reLaunch({ url: '/pages/home/home' })
      }
    })
  },

  onPause() {
    if (this.data.gameOver) return
    this.setData({ showPauseDialog: true })
  },

  closePauseDialog() {
    this.setData({ showPauseDialog: false })
  },

  continueGame() {
    this.setData({ showPauseDialog: false })
  },

  quitGame() {
    wx.reLaunch({ url: '/pages/home/home' })
  },

  onClickIngredient(e) {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return

    const id = Number(e.currentTarget.dataset.id)
    const index = this.data.ingredients.findIndex(item => item.id === id)
    if (index === -1) return

    const current = this.data.ingredients[index]
    if (!current || current.removed || current.blocked) return
    if (!this.canClickGuideTarget(current)) return

    if (this.getTrayCount() >= TRAY_SIZE) {
      if (this.data.playMode === 'day' && this.data.dayPhase === 'prep') {
        this.checkPrepTrayFull()
        return
      }
      this.triggerFail('\u5361\u69fd\u5df2\u6ee1\uff0c\u8ba2\u5355\u5931\u8d25')
      return
    }

    const ingredients = [...this.data.ingredients]
    ingredients[index] = {
      ...ingredients[index],
      clicking: true,
      active: true
    }

    this.setData({ ingredients, isBusy: true })

    setTimeout(() => {
      const latestIngredients = [...this.data.ingredients]
      const latestIndex = latestIngredients.findIndex(item => item.id === id)
      if (latestIndex === -1) {
        this.setData({ isBusy: false })
        return
      }

      const picked = latestIngredients[latestIndex]
      if (picked.removed) {
        this.setData({ isBusy: false })
        return
      }

      latestIngredients[latestIndex] = {
        ...picked,
        clicking: false,
        active: false,
        removed: true
      }

      this.setData({ ingredients: this.prepareBoardIngredients(latestIngredients) }, () => {
        this.pushToTray(picked)
      })
    }, 120)
  },

  canClickGuideTarget(item) {
    const guide = this.data.guide
    if (!guide.show || !guide.lockOthers) return true

    const highlightedIds = this.data.ingredients
      .filter(ingredient => ingredient.guideHighlighted)
      .map(ingredient => ingredient.id)

    if (highlightedIds.includes(item.id)) return true

    this.showToast('\u5148\u70b9\u9ad8\u4eae\u7684\u914d\u6599\uff0c\u8fd9\u6837\u66f4\u5bb9\u6613\u5b8c\u6210\u7b2c\u4e00\u676f\u5976\u8336')
    return false
  },

  pushToTray(item) {
    const compact = this.data.tray.filter(Boolean)
    if (compact.length >= TRAY_SIZE) {
      this.setData({ isBusy: false })
      this.triggerFail('\u5361\u69fd\u5df2\u6ee1\uff0c\u8ba2\u5355\u5931\u8d25')
      return
    }

    compact.push({
      sourceId: item.id,
      type: item.type,
      icon: item.icon,
      label: item.label,
      shapeClass: item.shapeClass
    })

    this.setData({ tray: fillTrayToFixedSize(compact) }, () => {
      this.updateTrayWarning()
      this.checkGuideAfterClick(item.type)
      this.resolveAfterMove()
    })
  },

  resolveAfterMove() {
    const matchedType = this.findMatchType()

    if (matchedType) {
      this.consumeMatch(matchedType)
      return
    }

    if (this.data.playMode === 'day' && this.data.dayPhase === 'prep') {
      this.checkPrepTrayFull()
      this.setData({ isBusy: false, comboCount: 0, comboBannerText: '' })
      return
    }

    this.checkFail()
    this.checkWin()
    this.setData({ isBusy: false, comboCount: 0, comboBannerText: '' })
  },

  checkPrepTrayFull() {
    if (this.getTrayCount() < TRAY_SIZE) return
    this.setData({
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      prepCollectedText: '卡槽已清空，未成组材料不会入库'
    })
    this.showToast('卡槽满了，未成组材料已清空')
  },

  findMatchType() {
    const counter = {}
    this.data.tray.forEach(item => {
      if (!item) return
      counter[item.type] = (counter[item.type] || 0) + 1
    })
    return Object.keys(counter).find(type => counter[type] >= 3) || ''
  },

  consumeMatch(type) {
    const compact = this.data.tray.filter(Boolean)
    let removed = 0
    const remained = compact.filter(item => {
      if (item.type === type && removed < 3) {
        removed++
        return false
      }
      return true
    })

    if (this.data.playMode === 'day' && this.data.dayPhase === 'prep') {
      const stockType = getStockTypeFromPrepType(type)
      const nextStock = stockType ? addStock(this.data.stock, stockType, 1) : this.data.stock
      this.saveInventory(nextStock)
      const stockMeta = stockType && createStockList(nextStock).find(item => item.type === stockType)
      const comboCount = this.data.comboCount + 1

      this.setData({
        tray: fillTrayToFixedSize(remained),
        stock: nextStock,
        stockList: createStockList(nextStock),
        availableIngredients: this.createIngredientButtons(this.data.selectedIngredients, nextStock),
        comboCount,
        bestCombo: Math.max(this.data.bestCombo, comboCount),
        prepCollectedText: stockMeta ? `收集 ${stockMeta.label} +1` : '这个材料暂时无法入库',
        comboBannerText: comboCount >= 2 ? `备料连击 x${comboCount}` : '',
        isBusy: false
      }, () => {
        this.updateTrayWarning()
        this.showToast(stockMeta ? `${stockMeta.label} +1` : '无法入库')
        const nextMatchedType = this.findMatchType()
        if (nextMatchedType) {
          setTimeout(() => {
            this.consumeMatch(nextMatchedType)
          }, 180)
        }
      })
      return
    }

    const comboCount = this.data.comboCount + 1
    const orderResult = this.applyMatchToOrder(type)
    const nextServiceStreak = orderResult.completedCustomer ? this.data.serviceStreak + 1 : this.data.serviceStreak
    const rewardResult = orderResult.completedCustomer
      ? calculateCustomerReward(orderResult.completedCustomer, nextServiceStreak)
      : null
    const activeTimerLimit = orderResult.currentCustomer ? orderResult.currentCustomer.patienceLimit : this.data.timeLimit
    const activeTimerLeft = orderResult.currentCustomer ? orderResult.currentCustomer.patienceLeft : this.data.timeLeft
    const earnedGold = rewardResult ? rewardResult.total : 0
    const nextGold = this.data.gold + earnedGold
    if (earnedGold > 0) {
      const app = getApp()
      app.globalData.gold = nextGold
      saveGlobalPlayerState(app.globalData)
    }

    this.setData({
      tray: fillTrayToFixedSize(remained),
      customers: orderResult.customers,
      currentCustomerIndex: orderResult.currentCustomerIndex,
      currentCustomer: orderResult.currentCustomer,
      nextCustomer: orderResult.nextCustomer,
      completedCount: orderResult.completedCount,
      comboCount,
      bestCombo: Math.max(this.data.bestCombo, comboCount),
      serviceStreak: nextServiceStreak,
      bestServiceStreak: Math.max(this.data.bestServiceStreak, nextServiceStreak),
      comboBannerText: orderResult.completedCustomer
        ? `服务连击 x${nextServiceStreak}`
        : comboCount >= 2 ? `Combo x${comboCount}` : '',
      lastRewardText: rewardResult ? `+${rewardResult.total} 金币` : this.data.lastRewardText,
      gold: nextGold,
      rewardGold: this.data.rewardGold + earnedGold,
      timeLimit: activeTimerLimit,
      timeLeft: activeTimerLeft,
      timeText: this.formatTime(activeTimerLeft),
      timerClass: this.getTimerClass(activeTimerLeft, activeTimerLimit)
    }, () => {
      this.updateTrayWarning()
      this.showMatchToast(type, rewardResult, orderResult)
      this.checkGuideAfterMatch(type, orderResult)

      const nextMatchedType = this.findMatchType()
      if (nextMatchedType) {
        setTimeout(() => {
          this.consumeMatch(nextMatchedType)
        }, 180)
        return
      }

      this.checkWin()
      if (!this.data.gameOver) this.checkFail()
      this.setData({
        isBusy: false,
        comboCount: 0,
        comboBannerText: orderResult.completedCustomer ? this.data.comboBannerText : ''
      })

      if (orderResult.completedCustomer) {
        clearTimeout(this.comboBannerTimer)
        this.comboBannerTimer = setTimeout(() => {
          if (!this.data.gameOver) this.setData({ comboBannerText: '' })
        }, 1200)
      }
    })
  },

  fillStorageSlots(list, capacity) {
    const result = [...list]
    while (result.length < capacity) {
      result.push(null)
    }
    return result.slice(0, capacity)
  },

  applyMatchToOrder(type) {
    const customers = this.data.customers.map(customer => ({
      ...customer,
      requirements: customer.requirements.map(requirement => ({ ...requirement }))
    }))
    let currentCustomerIndex = this.data.currentCustomerIndex
    let completedCount = this.data.completedCount
    const customer = customers[currentCustomerIndex]
    let matchedRequirement = null
    let completedCustomer = null

    if (customer && !customer.served) {
      const requirement = customer.requirements.find(item => item.type === type && item.progress < item.count)
      if (requirement) {
        requirement.progress += 1
        requirement.progressText = `${requirement.progress} / ${requirement.count}`
        matchedRequirement = requirement
      }

      if (customer.requirements.every(item => item.progress >= item.count)) {
        customer.served = true
        completedCustomer = customer
        completedCount += 1
        currentCustomerIndex += 1
      }
    }

    return {
      customers,
      currentCustomerIndex,
      currentCustomer: customers[currentCustomerIndex] || null,
      nextCustomer: customers[currentCustomerIndex + 1] || null,
      completedCount,
      matchedRequirement,
      completedCustomer
    }
  },

  showMatchToast(type, rewardResult, orderResult) {
    const label = INGREDIENT_META[type].label
    if (orderResult.completedCustomer) {
      this.showToast(`${orderResult.completedCustomer.drinkName}\u5b8c\u6210\uff01 +${rewardResult.total}\u91d1\u5e01 x${rewardResult.multiplier}`)
      return
    }

    if (orderResult.matchedRequirement) {
      this.showToast(`${label}\u8ba2\u5355\u8fdb\u5ea6 +1`)
      return
    }

    this.showToast(`${label}\u5907\u6599\u5b8c\u6210\uff0c\u6682\u5b58\u7b49\u5f85\u8ba2\u5355`)
  },

  getTrayCount() {
    return this.data.tray.filter(Boolean).length
  },

  updateTrayWarning() {
    const left = TRAY_SIZE - this.getTrayCount()
    let text = ''

    if (left === 2) {
      text = '\u6ce8\u610f\uff1a\u5361\u69fd\u4ec5\u52692\u683c'
    } else if (left === 1) {
      text = '\u5371\u9669\uff1a\u5361\u69fd\u4ec5\u52691\u683c'
    }

    this.setData({
      trayWarningText: text,
      trayStatusClass: left === 2 ? 'warn' : left === 1 ? 'danger' : ''
    })
  },

  checkFail() {
    if (this.data.gameOver) return

    const count = this.getTrayCount()
    if (count < TRAY_SIZE) return

    if (!this.findMatchType()) {
      this.triggerFail('\u5361\u69fd\u6ee1\u4e86\uff0c\u4e14\u672a\u80fd\u5f62\u6210\u4e09\u6d88')
    }
  },

  checkWin() {
    if (this.data.gameOver) return
    if (this.data.completedCount < this.data.targetCount) return

    if (this.data.playMode === 'day') {
      this.finishDay('今日目标完成')
      return
    }

    const star = calculateStarRating({
      status: 'win',
      trayCount: this.getTrayCount(),
      propUsedCount: this.data.propUsedCount,
      bestCombo: this.data.bestServiceStreak
    })

    this.setData({
      gameOver: true,
      boardStateClass: 'board-win'
    })
    clearInterval(this.countdownTimer)

    this.redirectTimer = setTimeout(() => {
      wx.redirectTo({
        url: `/pages/result/result?status=win&level=${this.data.level}&gold=${this.data.rewardGold}&star=${star}&served=${this.data.completedCount}&bestCombo=${this.data.bestServiceStreak}`
      })
    }, 700)
  },

  triggerFail(reason) {
    if (this.data.gameOver) return

    if (this.data.playMode === 'day') {
      this.finishDay(reason)
      return
    }

    this.setData({
      gameOver: true,
      isBusy: false,
      boardStateClass: 'board-fail'
    })
    clearInterval(this.countdownTimer)

    this.redirectTimer = setTimeout(() => {
      wx.redirectTo({
        url: `/pages/result/result?status=fail&level=${this.data.level}&reason=${encodeURIComponent(reason)}&served=${this.data.completedCount}&bestCombo=${this.data.bestServiceStreak}`
      })
    }, 500)
  },

  onUseProp(e) {
    if (this.data.isBusy || this.data.gameOver) return

    const type = e.currentTarget.dataset.type
    if (type === 'seal') return this.useSealCup()
    if (type === 'hint') return this.useRecipeHint()
    if (type === 'stash') return this.useColdStorage()
    if (type === 'addTime') return this.useAddTime()
  },

  buyBooster(type) {
    const app = getApp()
    const inventory = app.globalData.boosterInventory || {}
    const owned = Number(inventory[type] || 0)
    if (owned > 0) {
      app.globalData.boosterInventory = {
        ...inventory,
        [type]: owned - 1
      }
      saveGlobalPlayerState(app.globalData)
      this.setData({
        propUsedCount: this.data.propUsedCount + 1
      })
      this.showToast('\u5df2\u4f7f\u7528\u5546\u5e97\u5e93\u5b58\u9053\u5177')
      return BOOSTER_LIST.find(item => item.id === type) || null
    }

    const result = purchaseBooster(this.data.gold, type)
    if (!result.ok) {
      this.showToast(result.reason === 'not_enough_gold' ? '\u91d1\u5e01\u4e0d\u8db3\uff0c\u6682\u65f6\u65e0\u6cd5\u8d2d\u4e70\u9053\u5177' : '\u9053\u5177\u4e0d\u5b58\u5728')
      return null
    }

    this.setData({
      gold: result.gold,
      propUsedCount: this.data.propUsedCount + 1
    })
    app.globalData.gold = result.gold
    saveGlobalPlayerState(app.globalData)
    return result.booster
  },

  useSealCup() {
    if (this.data.sealUsed) {
      this.showToast('\u6e05\u7a7a\u5361\u69fd\u6bcf\u5c40\u53ea\u80fd\u4f7f\u75281\u6b21')
      return
    }

    if (this.getTrayCount() === 0) {
      this.showToast('\u5f53\u524d\u6ca1\u6709\u53ef\u5c01\u676f\u5185\u5bb9')
      return
    }

    const booster = this.buyBooster('seal')
    if (!booster) return

    const ingredients = this.restoreTrayItemsToBoard(this.data.tray.filter(Boolean))
    const shuffledIngredients = this.shuffleBoardIngredients(ingredients)

    this.setData({
      ingredients: shuffledIngredients,
      tray: fillTrayToFixedSize([]),
      sealUsed: true
    }, () => {
      this.updateTrayWarning()
      this.showToast(`${booster.name}\u751f\u6548\uff0c\u53f0\u9762\u5df2\u91cd\u7f6e`)
    })
  },

  restoreTrayItemsToBoard(trayItems) {
    const returnedIdSet = trayItems
      .map(item => item && item.sourceId)
      .filter(id => Number.isFinite(Number(id)))
      .reduce((result, id) => {
        result[Number(id)] = true
        return result
      }, {})

    const ingredients = this.data.ingredients.map(item => {
      if (!returnedIdSet[item.id]) return item
      return {
        ...item,
        removed: false,
        active: false,
        clicking: false
      }
    })

    return this.prepareBoardIngredients(ingredients)
  },

  shuffleBoardIngredients(ingredients) {
    const activeItems = ingredients.filter(item => !item.removed)
    const positions = activeItems.map(item => ({
      row: item.row,
      col: item.col,
      layer: item.layer,
      width: item.width,
      height: item.height
    }))
    const shuffledPositions = this.shuffleList(positions)
    let positionIndex = 0

    const shuffled = ingredients.map(item => {
      if (item.removed) return item

      const position = shuffledPositions[positionIndex]
      positionIndex += 1

      return {
        ...item,
        row: position.row,
        col: position.col,
        layer: position.layer,
        width: position.width,
        height: position.height,
        active: false,
        clicking: false
      }
    })

    return this.prepareBoardIngredients(shuffled)
  },

  shuffleList(list) {
    const result = [...list]
    for (let index = result.length - 1; index > 0; index--) {
      const swapIndex = (index * 7 + this.data.level + this.data.completedCount) % (index + 1)
      const current = result[index]
      result[index] = result[swapIndex]
      result[swapIndex] = current
    }
    return result
  },

  useRecipeHint() {
    const booster = this.buyBooster('hint')
    if (!booster) return

    const hint = this.createAssistantHint()
    if (hint.ids.length) {
      this.highlightHintGroup(hint.ids)
    }

    if (hint.text) {
      this.showToast(hint.text)
      return
    }

    this.showToast('\u6682\u65e0\u76f4\u63a5\u89e3\u6cd5\uff0c\u5efa\u8bae\u51b7\u85cf\u5361\u69fd\u6750\u6599\u6216\u91cd\u7f6e\u53f0\u9762')
  },

  createAssistantHint() {
    const groups = {}
    this.data.ingredients.forEach(item => {
      if (!item || item.removed || item.blocked) return
      if (!groups[item.type]) groups[item.type] = []
      groups[item.type].push(item)
    })

    const trayCounter = {}
    this.data.tray.forEach(item => {
      if (!item) return
      trayCounter[item.type] = (trayCounter[item.type] || 0) + 1
    })

    const currentCustomer = this.data.currentCustomer
    const neededTypes = currentCustomer && currentCustomer.requirements
      ? currentCustomer.requirements
        .filter(requirement => requirement.progress < requirement.count)
        .map(requirement => requirement.type)
      : []

    const orderedTypes = [
      ...neededTypes,
      ...Object.keys(groups).filter(type => !neededTypes.includes(type))
    ]

    const orderMatch = this.findMatchGroupByTypes(groups, neededTypes)
    if (orderMatch) {
      return {
        ids: orderMatch.items.map(item => item.id),
        text: `${INGREDIENT_META[orderMatch.type].label}\u53ef\u76f4\u63a5\u4e09\u6d88\uff0c\u4f18\u5148\u5b8c\u6210\u5f53\u524d\u8ba2\u5355`
      }
    }

    const anyMatch = this.findMatchGroupByTypes(groups, Object.keys(groups))
    if (anyMatch) {
      return {
        ids: anyMatch.items.map(item => item.id),
        text: `${INGREDIENT_META[anyMatch.type].label}\u53ef\u76f4\u63a5\u4e09\u6d88`
      }
    }

    for (const type of orderedTypes) {
      const trayCount = trayCounter[type] || 0
      const needFromBoard = 3 - trayCount
      if (trayCount > 0 && needFromBoard > 0 && groups[type] && groups[type].length >= needFromBoard) {
        return {
          ids: groups[type].slice(0, needFromBoard).map(item => item.id),
          text: `\u5361\u69fd\u5df2\u6709${trayCount}\u4e2a${INGREDIENT_META[type].label}\uff0c\u6536\u96c6\u9ad8\u4eae\u6750\u6599\u53ef\u4e09\u6d88`
        }
      }
    }

    const blockerHint = this.findBlockedRequirementHint(neededTypes)
    if (blockerHint) return blockerHint

    const suggestion = this.getBestHintType()
    if (suggestion) {
      return {
        ids: [],
        text: `\u63d0\u793a\uff1a\u4f18\u5148\u6536\u96c6 ${INGREDIENT_META[suggestion].label}`
      }
    }

    return {
      ids: [],
      text: ''
    }
  },

  findMatchGroupByTypes(groups, types) {
    for (const type of types) {
      if (groups[type] && groups[type].length >= 3) {
        return {
          type,
          items: groups[type].slice(0, 3)
        }
      }
    }
    return null
  },

  findBlockedRequirementHint(neededTypes) {
    for (const type of neededTypes) {
      const blockedTarget = this.data.ingredients.find(item => {
        return item && !item.removed && item.blocked && item.type === type
      })
      if (!blockedTarget) continue

      const blockers = this.data.ingredients.filter(item => {
        return item &&
          !item.removed &&
          !item.blocked &&
          item.layer > blockedTarget.layer &&
          this.rectanglesOverlap(blockedTarget, item)
      })

      if (blockers.length) {
        return {
          ids: blockers.slice(0, 3).map(item => item.id),
          text: `\u5148\u79fb\u9664\u9ad8\u4eae\u6750\u6599\uff0c\u89e3\u9501${INGREDIENT_META[type].label}`
        }
      }
    }

    return null
  },

  rectanglesOverlap(left, right) {
    return left.col < right.col + right.width &&
      left.col + left.width > right.col &&
      left.row < right.row + right.height &&
      left.row + left.height > right.row
  },

  highlightHintGroup(ids) {
    const hintMap = ids.reduce((result, id) => {
      result[id] = true
      return result
    }, {})

    const ingredients = this.data.ingredients.map(item => ({
      ...item,
      hinted: Boolean(hintMap[item.id])
    }))

    clearTimeout(this.hintTimer)
    this.setData({
      ingredients: this.prepareBoardIngredients(ingredients)
    })

    this.hintTimer = setTimeout(() => {
      this.clearHintHighlights()
    }, 3000)
  },

  clearHintHighlights() {
    const ingredients = this.data.ingredients.map(item => ({
      ...item,
      hinted: false
    }))
    this.setData({
      ingredients: this.prepareBoardIngredients(ingredients)
    })
  },

  getBestHintType() {
    const customer = this.data.currentCustomer
    if (customer && !customer.served) {
      const needed = customer.requirements.find(item => item.progress < item.count)
      if (needed) return needed.type
    }

    const visibleCounter = {}
    this.data.ingredients.forEach(item => {
      if (!item || item.removed || item.blocked) return
      visibleCounter[item.type] = (visibleCounter[item.type] || 0) + 1
    })

    let bestType = ''
    let bestCount = 0
    Object.keys(visibleCounter).forEach(type => {
      if (visibleCounter[type] > bestCount) {
        bestCount = visibleCounter[type]
        bestType = type
      }
    })
    return bestType
  },

  useColdStorage() {
    const compact = this.data.tray.filter(Boolean)
    if (!compact.length) {
      this.showToast('\u6682\u65e0\u53ef\u6682\u5b58\u914d\u6599')
      return
    }
    if (this.data.coldStorage.length >= this.data.coldStorageCapacity) {
      this.showToast('\u51b0\u67dc\u5df2\u6ee1\uff0c\u53ef\u5728\u5546\u5e97\u5347\u7ea7\u5bb9\u91cf')
      return
    }

    const booster = this.buyBooster('stash')
    if (!booster) return

    const returnedItem = compact.pop()
    const coldStorage = [...this.data.coldStorage, returnedItem]

    this.setData({
      coldStorage,
      coldStorageSlots: this.fillStorageSlots(coldStorage, this.data.coldStorageCapacity),
      tray: fillTrayToFixedSize(compact)
    }, () => {
      this.updateTrayWarning()
      this.showToast(`${booster.name}\u751f\u6548\uff0c\u5df2\u51b7\u85cf1\u4e2a\u914d\u6599`)
    })
  },

  onUseColdStoredItem(e) {
    if (this.data.isBusy || this.data.gameOver || this.data.showPauseDialog) return

    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.coldStorage[index]
    if (!item) return

    if (this.getTrayCount() >= TRAY_SIZE) {
      this.showToast('\u5361\u69fd\u5df2\u6ee1\uff0c\u6682\u65f6\u65e0\u6cd5\u53d6\u51fa\u51b7\u85cf\u914d\u6599')
      return
    }

    const coldStorage = this.data.coldStorage.filter((_, itemIndex) => itemIndex !== index)
    this.setData({
      isBusy: true,
      coldStorage,
      coldStorageSlots: this.fillStorageSlots(coldStorage, this.data.coldStorageCapacity)
    }, () => {
      this.pushToTray(item)
      this.showToast(`\u53d6\u51fa ${item.label}`)
    })
  },

  useAddTime() {
    const currentCustomer = this.data.currentCustomer
    if (!currentCustomer) {
      this.showToast('\u6682\u65e0\u6b63\u5728\u7b49\u5f85\u7684\u987e\u5ba2')
      return
    }

    const booster = this.buyBooster('addTime')
    if (!booster) return

    const nextTime = currentCustomer.patienceLeft + booster.seconds
    const customers = this.data.customers.map(customer => {
      if (customer.id !== currentCustomer.id) return customer
      return {
        ...customer,
        patienceLeft: nextTime,
        patienceText: this.formatTime(nextTime),
        patienceClass: this.getTimerClass(nextTime, customer.patienceLimit)
      }
    })
    const updatedCustomer = customers[this.data.currentCustomerIndex] || null

    this.setData({
      customers,
      currentCustomer: updatedCustomer,
      timeLeft: nextTime,
      timeText: this.formatTime(nextTime),
      timerClass: this.getTimerClass(nextTime, currentCustomer.patienceLimit)
    }, () => {
      this.showToast(`${booster.name}\u751f\u6548\uff0c\u5f53\u524d\u987e\u5ba2 +${booster.seconds}\u79d2`)
    })
  },

  checkGuideAfterClick(type) {
    const { level, guide, tray } = this.data
    if (level === 1 && guide.show && guide.key === 'level1' && type === guide.targetType) {
      const guideTypeCount = tray.filter(item => item && item.type === guide.targetType).length
      this.setGuide({
        ...guide,
        step: Math.max(guide.step, guideTypeCount),
        text: guideTypeCount >= 2
          ? '\u518d\u70b9\u4e00\u4e2a\u9ad8\u4eae\u914d\u6599\uff0c3\u4e2a\u76f8\u540c\u6750\u6599\u4f1a\u81ea\u52a8\u5408\u6210\u8ba2\u5355\u8fdb\u5ea6\u3002'
          : '\u6750\u6599\u5df2\u8fdb\u5165\u5361\u69fd\u3002\u7ee7\u7eed\u70b9\u540c\u4e00\u79cd\u9ad8\u4eae\u914d\u6599\uff0c\u51d1\u6ee13\u4e2a\u3002'
      })
    }
  },

  checkGuideAfterMatch(type, orderResult) {
    const { level, guide } = this.data
    if (level === 1 && guide.key === 'level1') {
      if (orderResult && orderResult.completedCustomer) {
        this.completeGuide('level1Done')
        return
      }

      if (orderResult && orderResult.matchedRequirement) {
        this.showRequirementGuide(`${INGREDIENT_META[type].label}\u5df2\u586b\u5165\u8ba2\u5355\u3002\u73b0\u5728\u7ee7\u7eed\u627e\u4e0b\u4e00\u79cd\u9ad8\u4eae\u914d\u6599\u3002`)
      }
    }
  },

  hideGuide() {
    const guideKey = this.data.guide.key
    if (guideKey === 'level2') {
      this.completeGuide('level2Done')
      return
    }

    this.setGuide(this.getEmptyGuide())
  },

  completeGuide(flag) {
    const app = getApp()
    app.globalData.guide = {
      ...(app.globalData.guide || {}),
      [flag]: true
    }
    saveGlobalPlayerState(app.globalData)
    this.setGuide(this.getEmptyGuide())
  },

  startCountdown() {
    clearInterval(this.countdownTimer)
    this.countdownTimer = setInterval(() => {
      if (this.data.gameOver || this.data.showPauseDialog) return
      if (this.data.playMode === 'day') {
        if (this.data.dayPhase === 'prep') {
          const nextDayTime = Math.max(0, this.data.dayTimeLeft - 1)
          const nextPrepTime = Math.max(0, this.data.prepTimeLeft - 1)
          this.setData({
            dayTimeLeft: nextDayTime,
            dayTimeText: this.formatTime(nextDayTime),
            prepTimeLeft: nextPrepTime,
            prepTimeText: this.formatTime(nextPrepTime),
            timeLeft: nextDayTime,
            timeText: this.formatTime(nextDayTime),
            timerClass: this.getTimerClass(nextDayTime, DAY_CONFIG.totalSeconds)
          })

          if (nextDayTime <= 0) {
            this.finishDay('今日营业时间结束')
            return
          }

          if (nextPrepTime <= 0) {
            this.finishCollectRun('备货时间结束，可以开始营业')
          }
          return
        }

        if (this.data.dayPhase === 'service') {
          const currentCustomer = this.data.currentCustomer
          const nextDayTime = Math.max(0, this.data.dayTimeLeft - 1)
          const nextPatience = currentCustomer ? Math.max(0, currentCustomer.patienceLeft - 1) : 0
          const updatedCustomer = currentCustomer
            ? this.decorateOrderCustomer({
              ...currentCustomer,
              patienceLeft: nextPatience
            })
            : null

          this.setData({
            dayTimeLeft: nextDayTime,
            dayTimeText: this.formatTime(nextDayTime),
            timeLeft: nextDayTime,
            timeText: this.formatTime(nextDayTime),
            timerClass: this.getTimerClass(nextDayTime, DAY_CONFIG.totalSeconds),
            currentCustomer: updatedCustomer
          })

          if (nextDayTime <= 0) {
            this.finishDay('今日营业时间结束')
            return
          }

          if (updatedCustomer && nextPatience <= 0) {
            this.handleOrderTimeout(updatedCustomer)
          }
          return
        }

        return
      }

      const currentCustomer = this.data.currentCustomer
      if (!currentCustomer) return

      const nextTime = currentCustomer.patienceLeft - 1
      if (this.data.playMode === 'order') {
        const updatedCustomer = this.decorateOrderCustomer({
          ...currentCustomer,
          patienceLeft: Math.max(0, nextTime)
        })

        if (nextTime <= 0) {
          this.setData({
            currentCustomer: updatedCustomer,
            timeLeft: 0,
            timeText: this.formatTime(0),
            timerClass: 'danger'
          }, () => {
            this.handleOrderTimeout(updatedCustomer)
          })
          return
        }

        this.setData({
          currentCustomer: updatedCustomer,
          timeLeft: updatedCustomer.patienceLeft,
          timeText: updatedCustomer.patienceText,
          timerClass: updatedCustomer.patienceClass
        })
        return
      }

      const customers = this.data.customers.map(customer => {
        if (customer.id !== currentCustomer.id) return customer
        return {
          ...customer,
          patienceLeft: Math.max(0, nextTime),
          patienceText: this.formatTime(Math.max(0, nextTime)),
          patienceClass: this.getTimerClass(Math.max(0, nextTime), customer.patienceLimit)
        }
      })
      const updatedCustomer = customers[this.data.currentCustomerIndex] || null

      if (nextTime <= 0) {
        this.setData({
          customers,
          currentCustomer: updatedCustomer,
          timeLeft: 0,
          timeText: this.formatTime(0),
          timerClass: 'danger'
        })
        this.triggerFail(`${currentCustomer.name}\u7b49\u592a\u4e45\uff0c\u8ba2\u5355\u8d85\u65f6`)
        return
      }

      this.setData({
        customers,
        currentCustomer: updatedCustomer,
        timeLeft: nextTime,
        timeText: this.formatTime(nextTime),
        timerClass: this.getTimerClass(nextTime, currentCustomer.patienceLimit)
      })
    }, 1000)
  },

  getTimerClass(timeLeft, timeLimit) {
    if (timeLeft <= 15) return 'danger'
    if (timeLeft <= Math.ceil(timeLimit * 0.35)) return 'warn'
    return ''
  },

  formatTime(seconds) {
    const safeSeconds = Math.max(0, Number(seconds || 0))
    const minute = Math.floor(safeSeconds / 60)
    const second = safeSeconds % 60
    return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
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
    }, 1500)
  },

  onUnload() {
    clearTimeout(this.toastTimer)
    clearTimeout(this.redirectTimer)
    clearTimeout(this.comboBannerTimer)
    clearTimeout(this.hintTimer)
    clearInterval(this.countdownTimer)
  }
})
