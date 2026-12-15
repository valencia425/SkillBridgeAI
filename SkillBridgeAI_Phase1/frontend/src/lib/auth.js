const ACCESS_TOKEN_KEY = 'skillbridge.auth.accessToken'
const USER_KEY = 'skillbridge.auth.user'
const EXPIRES_AT_KEY = 'skillbridge.auth.expiresAt'

export function getAccessToken() {
  for (const storage of [localStorage, sessionStorage]) {
    const token = storage.getItem(ACCESS_TOKEN_KEY)
    if (!token) continue
    const expiresAt = Date.parse(storage.getItem(EXPIRES_AT_KEY) || '')
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      storage.removeItem(ACCESS_TOKEN_KEY)
      storage.removeItem(USER_KEY)
      storage.removeItem(EXPIRES_AT_KEY)
      continue
    }
    return token
  }
  return null
}

export function getStoredUser() {
  for (const storage of [localStorage, sessionStorage]) {
    const rawUser = storage.getItem(USER_KEY)
    if (!rawUser) continue
    try {
      return JSON.parse(rawUser)
    } catch {
      storage.removeItem(USER_KEY)
    }
  }
  return null
}

export function saveAuthSession(data, rememberMe) {
  if (!data?.access_token || !data?.user || !data?.expires_at) {
    throw new Error('The server returned an incomplete sign-in response.')
  }

  clearAuthSession()
  const storage = rememberMe ? localStorage : sessionStorage
  storage.setItem(ACCESS_TOKEN_KEY, data.access_token)
  storage.setItem(USER_KEY, JSON.stringify(data.user))
  storage.setItem(EXPIRES_AT_KEY, data.expires_at)
}

export function clearAuthSession() {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(ACCESS_TOKEN_KEY)
    storage.removeItem(USER_KEY)
    storage.removeItem(EXPIRES_AT_KEY)
  }
}
