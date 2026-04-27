const {
  TRAY_SIZE,
  INGREDIENT_META,
  createLevelData,
  createDailyChallengeData,
  calculateStarRating,
  fillTrayToFixedSize,
  markBlockedIngredients
} = require('../../utils/levels')

Page({
  data: {
    level: 1,
    mode: 'level',
    gold: 1280,
    rewardGold: 0,

    target: '',
    targetCount: 1,
    completedCount: 0,
    timeLimit: 120,
    timeLeft: 120,
    timeText: '02:00',

    customers: [],
    currentCustomerIndex: 0,
    currentCustomer: null,
    comboCount: 0,
    bestCombo: 0,
    propUsedCount: 0,
    comboBannerText: '',

    ingredients: [],
    tray: fillTrayToFixedSize([]),
    trayWarningText: '',
    trayStatusClass: '',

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
    const level = Number(options.level || 1)
    const mode = options.mode || 'level'
    const levelData = mode === 'daily' ? createDailyChallengeData() : createLevelData(level)
    const customers = this.prepareCustomers(levelData.customers || [])
    const ingredients = this.prepareBoardIngredients(levelData.ingredients.map(item => ({
      ...item,
      ...INGREDIENT_META[item.type],
      active: false,
      clicking: false
    })))

    this.setData({
      level: levelData.level || level,
      mode,
      target: levelData.target,
      targetCount: levelData.targetCount,
      completedCount: 0,
      timeLimit: levelData.timeLimit,
      timeLeft: levelData.timeLimit,
      timeText: this.formatTime(levelData.timeLimit),
      customers,
      currentCustomerIndex: 0,
      currentCustomer: customers[0] || null,
      comboCount: 0,
      bestCombo: 0,
      propUsedCount: 0,
      comboBannerText: '',
      rewardGold: 0,
      ingredients,
      tray: fillTrayToFixedSize([]),
      trayWarningText: '',
      trayStatusClass: '',
      isBusy: false,
      gameOver: false,
      boardStateClass: ''
    })

    this.initGuide(level, levelData.guideStep)
    this.startCountdown()
  },

  prepareCustomers(customers) {
    return customers.map(customer => ({
      ...customer,
      served: false,
      requirements: customer.requirements.map(requirement => ({
        ...requirement,
        progress: Number(requirement.progress || 0),
        progressText: `${Number(requirement.progress || 0)} / ${requirement.count}`
      }))
    }))
  },

  prepareBoardIngredients(ingredients) {
    return markBlockedIngredients(ingredients).map(item => ({
      ...item,
      tileStyle: this.getTileStyle(item),
      layerClass: `layer-${Math.min(item.layer, 3)}`,
      pieceClass: `ingredient-piece ${item.shapeClass || ''}`
    }))
  },

  getTileStyle(item) {
    const cellSize = 46
    const leftOffset = 40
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
    const reward = 30 + Math.max(0, comboCount - 1) * 10
    const orderResult = this.applyMatchToOrder(type)

    this.setData({
      tray: fillTrayToFixedSize(remained),
      customers: orderResult.customers,
      currentCustomerIndex: orderResult.currentCustomerIndex,
      currentCustomer: orderResult.currentCustomer,
      completedCount: orderResult.completedCount,
      comboCount,
      bestCombo: Math.max(this.data.bestCombo, comboCount),
      comboBannerText: comboCount >= 2 ? `Combo x${comboCount}` : '',
      gold: this.data.gold + reward,
      rewardGold: this.data.rewardGold + reward
    }, () => {
      this.updateTrayWarning()
      this.showMatchToast(type, reward, orderResult)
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
      this.setData({ isBusy: false, comboCount: 0, comboBannerText: '' })
    })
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
        currentCustomerIndex = Math.min(customers.length - 1, currentCustomerIndex + 1)
      }
    }

    return {
      customers,
      currentCustomerIndex,
      currentCustomer: customers[currentCustomerIndex] || null,
      completedCount,
      matchedRequirement,
      completedCustomer
    }
  },

  showMatchToast(type, reward, orderResult) {
    const label = INGREDIENT_META[type].label
    if (orderResult.completedCustomer) {
      this.showToast(`${orderResult.completedCustomer.drinkName}\u5b8c\u6210\uff01 +${reward}\u91d1\u5e01`)
      return
    }

    if (orderResult.matchedRequirement) {
      this.showToast(`${label}\u8ba2\u5355\u8fdb\u5ea6 +1`)
      return
    }

    this.showToast(`${label}\u5907\u6599 +${reward}\u91d1\u5e01`)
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
      bestCombo: this.data.bestCombo
    })

    this.setData({
      gameOver: true,
      boardStateClass: 'board-win'
    })
    clearInterval(this.countdownTimer)

    this.redirectTimer = setTimeout(() => {
      wx.redirectTo({
        url: `/pages/result/result?status=win&level=${this.data.level}&gold=${this.data.rewardGold}&star=${star}&served=${this.data.completedCount}&bestCombo=${this.data.bestCombo}`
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
        url: `/pages/result/result?status=fail&level=${this.data.level}&reason=${encodeURIComponent(reason)}&served=${this.data.completedCount}&bestCombo=${this.data.bestCombo}`
      })
    }, 500)
  },

  onUseProp(e) {
    if (this.data.isBusy || this.data.gameOver) return

    const type = e.currentTarget.dataset.type
    if (type === 'seal') return this.useSealCup()
    if (type === 'hint') return this.useRecipeHint()
    if (type === 'stash') return this.useColdStorage()
  },

  useSealCup() {
    if (this.getTrayCount() === 0) {
      this.showToast('\u5f53\u524d\u6ca1\u6709\u53ef\u5c01\u676f\u5185\u5bb9')
      return
    }

    this.setData({
      tray: fillTrayToFixedSize([]),
      propUsedCount: this.data.propUsedCount + 1,
      gold: this.data.gold + 20,
      rewardGold: this.data.rewardGold + 20
    }, () => {
      this.updateTrayWarning()
      this.showToast('\u5361\u69fd\u5df2\u6e05\u7a7a')
    })
  },

  useRecipeHint() {
    const suggestion = this.getBestHintType()
    if (suggestion) {
      this.showToast(`\u63d0\u793a\uff1a\u4f18\u5148\u6536\u96c6 ${INGREDIENT_META[suggestion].label}`)
    } else {
      this.showToast('\u63d0\u793a\uff1a\u4f18\u5148\u5b8c\u6210\u5f53\u524d\u987e\u5ba2\u8ba2\u5355')
    }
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

    compact.pop()

    this.setData({
      tray: fillTrayToFixedSize(compact),
      propUsedCount: this.data.propUsedCount + 1
    }, () => {
      this.updateTrayWarning()
      this.showToast('\u5df2\u51b7\u85cf\u6682\u5b581\u4e2a\u914d\u6599')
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
      const nextTime = this.data.timeLeft - 1
      if (nextTime <= 0) {
        this.setData({
          timeLeft: 0,
          timeText: this.formatTime(0)
        })
        this.triggerFail('\u987e\u5ba2\u7b49\u592a\u4e45\uff0c\u8ba2\u5355\u8d85\u65f6')
        return
      }

      this.setData({
        timeLeft: nextTime,
        timeText: this.formatTime(nextTime)
      })
    }, 1000)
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
    clearInterval(this.countdownTimer)
  }
})
