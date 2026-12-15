const ACTIVITY_KEY = 'skillbridge_recent_activities'

export function readActivities() {
  try {
    const activities = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || '[]')
    return Array.isArray(activities) ? activities : []
  } catch {
    return []
  }
}

export function trackActivity(activity) {
  const activities = readActivities()
  const entry = { ...activity, timestamp: activity.timestamp || new Date().toISOString() }
  const existingIndex = activities.findIndex(item => item.id === entry.id)

  if (existingIndex >= 0) activities.splice(existingIndex, 1)
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify([entry, ...activities].slice(0, 30)))
}
