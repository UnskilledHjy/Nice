Page({
  data: {
    gold: 1280,
    diamond: 36,
    toast: {
      show: false,
      text: ''
    }
  },

  onShow() {
    const app = getApp()
    this.setData({
      gold: app.globalData.gold,
      diamond: app.globalData.diamond
    })
  },

  onStartBusiness() {
    wx.navigateTo({
      url: '/pages/game/game?level=1&mode=level'
    })
  },

  goLevelMode() {
    wx.navigateTo({
      url: '/pages/game/game?level=1&mode=level'
    })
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
