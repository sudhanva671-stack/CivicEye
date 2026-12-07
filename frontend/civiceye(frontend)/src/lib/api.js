
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws')

const TOKEN_KEY = 'civiceye_token'
const USER_KEY = 'civiceye_user'

export function saveSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token)
  sessionStorage.setItem(USER_KEY, JSON.stringify(user))

  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function getUser() {
  try {
    const user = sessionStorage.getItem(USER_KEY)
    return user ? JSON.parse(user) : null
  } catch {
    return null
  }
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(USER_KEY)
}

export async function apiRequest(path, options = {}) {
  const token = getToken()

  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { 'Content-Type': 'application/json' }),
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    })
  } catch (error) {
    console.error('Network error:', error)
    throw new Error(
      'Cannot connect to the backend. Check that your server is running.'
    )
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) {
      clearSession()
      window.dispatchEvent(
        new Event('civiceye:unauthorized')
      )
    }

    let message = 'Request failed. Please try again.'

    if (typeof data.detail === 'string') {
      message = data.detail
    } else if (Array.isArray(data.detail)) {
      message = data.detail
        .map((item) => {
          const field = item.loc?.slice(1).join('.')
          return `${field ? field + ': ' : ''}${item.msg}`
        })
        .join(', ')
    }

    console.error('API request failed:', {
      path,
      status: response.status,
      response: data,
    })

    throw new Error(message)
  }

  return data
}
