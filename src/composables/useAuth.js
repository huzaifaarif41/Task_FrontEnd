import { ref } from 'vue'
import { API_BASE_URL } from '../config/api'

export function useAuth() {

  // ── State ──────────────────────────────────────────
  const loading = ref(false)
  const error   = ref(null)

  // ── Register ───────────────────────────────────────
  async function register(username, password) {
    loading.value = true
    error.value   = null

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password })
      })

      const data = await response.json()

      if (!response.ok) {
        error.value = data.message || 'Registration failed.'
        return null
      }

      // Save token + username to localStorage
      localStorage.setItem('chat_token',    data.token)
      localStorage.setItem('chat_username', data.username)

      return data

    } catch {
      error.value = 'Could not connect to server.'
      return null
    } finally {
      loading.value = false
    }
  }

  // ── Login ──────────────────────────────────────────
  async function login(username, password) {
    loading.value = true
    error.value   = null

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password })
      })

      const data = await response.json()

      if (!response.ok) {
        error.value = data.message || 'Login failed.'
        return null
      }

      // Save token + username to localStorage
      localStorage.setItem('chat_token',    data.token)
      localStorage.setItem('chat_username', data.username)

      return data

    } catch {
      error.value = 'Could not connect to server.'
      return null
    } finally {
      loading.value = false
    }
  }

  // ── Logout ─────────────────────────────────────────
  function logout() {
    localStorage.removeItem('chat_token')
    localStorage.removeItem('chat_username')
  }

  // ── Get saved user ─────────────────────────────────
  function getSavedUser() {
    return {
      token:    localStorage.getItem('chat_token'),
      username: localStorage.getItem('chat_username')
    }
  }

  return {
    loading,
    error,
    register,
    login,
    logout,
    getSavedUser
  }
}
