const {
  createInitialRecipeState
} = require('./utils/recipes')
const {
  createInitialStorageState
} = require('./utils/storage')

App({
  globalData: {
    gold: 1280,
    diamond: 36,
    boosterInventory: {},
    recipes: createInitialRecipeState(),
    storage: createInitialStorageState()
  }
})

