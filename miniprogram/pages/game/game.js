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

Page({
  data: {
    level: 1,
    mode: 'level',
    gold: 1280,
    rewardGold: 0,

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

    ingredients: [],
    tray: fillTrayToFixedSize([]),
    trayWarningText: '',
    trayStatusClass: '',
    coldStorage: [],
    coldStorageSlots: [],
    coldStorageCapacity: 1,
    sealUsed: false,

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
      step: 0
    }
  },

  onLoad(options) {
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
      hinted: Boolean(item.hinted)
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
    if (level === 1 && step === 1) {
      this.setData({
        guide: {
          show: true,
          text: '\u5148\u70b9\u51fb3\u4e2a\u73cd\u73e0\uff0c\u4e3a\u7b2c\u4e00\u4f4d\u987e\u5ba2\u51c6\u5907\u73cd\u73e0\u5976\u8336\u3002',
          step: 1
        }
      })
    } else if (level === 2 && step === 1) {
      this.setData({
        guide: {
          show: true,
          text: '\u987e\u5ba2\u4f1a\u8fde\u7eed\u70b9\u5355\uff0c\u4f18\u5148\u6d88\u9664\u5f53\u524d\u8ba2\u5355\u9700\u8981\u7684\u914d\u6599\u3002',
          step: 1
        }
      })
    }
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

    if (this.getTrayCount() >= TRAY_SIZE) {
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

    this.checkFail()
    this.checkWin()
    this.setData({ isBusy: false, comboCount: 0, comboBannerText: '' })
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
      getApp().globalData.gold = nextGold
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
      this.checkGuideAfterMatch()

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
    if (level === 1 && guide.show && guide.step === 1 && type === 'pearl') {
      const pearlCount = tray.filter(item => item && item.type === 'pearl').length
      if (pearlCount >= 2) {
        this.setData({
          guide: {
            show: true,
            text: '\u7ee7\u7eed\u70b9\u51fb\u73cd\u73e0\uff0c\u51d1\u9f503\u4e2a\u5c31\u4f1a\u81ea\u52a8\u7ed9\u8ba2\u5355\u52a0\u8fdb\u5ea6\u3002',
            step: 2
          }
        })
      }
    }
  },

  checkGuideAfterMatch() {
    const { level, guide } = this.data
    if (level === 1 && guide.step <= 2) {
      this.setData({
        guide: {
          show: true,
          text: '\u4e09\u6d88\u6210\u529f\u540e\uff0c\u5bf9\u5e94\u914d\u6599\u4f1a\u586b\u5165\u5f53\u524d\u987e\u5ba2\u7684\u5976\u8336\u8ba2\u5355\u3002',
          step: 3
        }
      })
    }
  },

  hideGuide() {
    this.setData({
      guide: {
        ...this.data.guide,
        show: false
      }
    })
  },

  startCountdown() {
    clearInterval(this.countdownTimer)
    this.countdownTimer = setInterval(() => {
      if (this.data.gameOver || this.data.showPauseDialog) return
      const currentCustomer = this.data.currentCustomer
      if (!currentCustomer) return

      const nextTime = currentCustomer.patienceLeft - 1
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
