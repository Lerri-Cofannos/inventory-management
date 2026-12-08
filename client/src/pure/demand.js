export const getChangePercent = (forecast) => {
  const current = Number(forecast.current_demand)
  if (!current) {return '0.0'}
  const change = ((Number(forecast.forecasted_demand) - current) / current * 100).toFixed(1)
  return Number(change) > 0 ? `+${change}` : change
}

export const getChangeColor = (forecast) => {
  if (!forecast.current_demand) {return '#3b82f6'}

  const change = forecast.forecasted_demand - forecast.current_demand
  const changePercent = Math.abs((change / forecast.current_demand) * 100)

  if (changePercent <= 2) {return '#3b82f6'}
  if (change > 0) {return '#10b981'}
  if (change < 0) {return '#ef4444'}
  return '#3b82f6'
}
