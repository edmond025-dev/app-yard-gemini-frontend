export function setAuthToken(token: string) {
  if (typeof window === 'undefined') return
  localStorage.setItem('appyard_token', token)
  document.cookie = `appyard_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`
}

export function clearAuthToken() {
  if (typeof window === 'undefined') return
  localStorage.removeItem('appyard_token')
  document.cookie = 'appyard_token=; path=/; max-age=0; SameSite=Lax'
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('appyard_token')
}