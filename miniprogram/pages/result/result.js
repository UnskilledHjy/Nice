Page({
  data: {
    status: 'win',
    level: 1,
    rewardGold: 0,
    reason: '卡槽满了',
    star: 3
  },

  onLoad(options) {
    this.setData({
      status: options.status || 'win',
      level: Number(options.level || 1),
      rewardGold: Number(options.gold || 0),
      reason: options.reason ? decodeURIComponent(options.reason) : '操作失误'
    })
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
