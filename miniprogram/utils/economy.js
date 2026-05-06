function calculateStreakMultiplier(streakCount) {
  const safeStreak = Math.max(1, Number(streakCount || 1))
  if (safeStreak >= 4) return 2
  if (safeStreak === 3) return 1.5
  if (safeStreak === 2) return 1.2
  return 1
}

function calculateTimeBonus(basePrice, patienceLeft, patienceLimit) {
  const safeBase = Math.max(0, Number(basePrice || 0))
  const safeLimit = Math.max(1, Number(patienceLimit || 1))
  const safeLeft = Math.max(0, Number(patienceLeft || 0))
  const ratio = Math.min(1, safeLeft / safeLimit)
  return Math.round(safeBase * 0.35 * ratio)
}

function calculateCustomerReward(customer, streakCount) {
  const basePrice = Math.max(0, Number(customer && customer.basePrice || 0))
  const patienceLeft = Math.max(0, Number(customer && customer.patienceLeft || 0))
  const patienceLimit = Math.max(1, Number(customer && customer.patienceLimit || 1))
  const timeBonus = calculateTimeBonus(basePrice, patienceLeft, patienceLimit)
  const multiplier = calculateStreakMultiplier(streakCount)
  const total = Math.round((basePrice + timeBonus) * multiplier)

  return {
    basePrice,
    timeBonus,
    multiplier,
    total
  }
}

module.exports = {
  calculateStreakMultiplier,
  calculateTimeBonus,
  calculateCustomerReward
}
