const {
  createDefaultPlayerState,
  loadPlayerStateToApp
} = require('./utils/player-state')

App({
  globalData: createDefaultPlayerState(),

  onLaunch() {
    loadPlayerStateToApp(this)
  }
})

