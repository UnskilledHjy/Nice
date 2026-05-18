Page({
  data: {
    gold: 1280,
    diamond: 36,
    highestLevel: 1,
    toast: {
      show: false,
      text: ''
    }
  },

  onShow() {
    const app = getApp()
    this.setData({
      gold: app.globalData.gold,
      diamond: app.globalData.diamond,
      highestLevel: app.globalData.highestLevel || 1
    })
  },

  onStartBusiness() {
    const level = this.getContinueLevel()
    wx.navigateTo({
      url: `/pages/game/game?level=${level}&mode=level`
    })
  },

  goLevelMode() {
    const level = this.getContinueLevel()
    wx.navigateTo({
      url: `/pages/game/game?level=${level}&mode=level`
    })
  },

  getContinueLevel() {
    const app = getApp()
    return Math.max(1, Number(app.globalData.highestLevel || 1))
  },

  goDailyChallenge() {
    wx.navigateTo({
      url: '/pages/game/game?mode=daily'
    })
  },

  goShop() {
    wx.navigateTo({
      url: '/pages/shop/shop'
    })
  },

  goSetting() {
    this.showToast('设置功能开发中')
  },

  showComingSoon(e) {
    const name = e.currentTarget.dataset.name || '该功能'
    this.showToast(`${name}即将开放`)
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
    }, 1600)
  },

  onUnload() {
    clearTimeout(this.toastTimer)
  }
})
