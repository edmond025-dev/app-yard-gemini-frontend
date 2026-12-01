export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api'
  const url = path.startsWith('http') ? path : `${baseUrl}${path}`

  const token = getAuthToken()
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData

  const headers = new Headers(init?.headers)

  // Let the browser set multipart/form-data (with boundary) automatically for FormData
  if (!isFormData && !headers.has('Content-Type') && init?.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers,
  })

  if (!res.ok) {
    const data = await res.json().catch(() => null)
    const message =
      data?.errors?.[0]?.message ||
      data?.message ||
      `Request failed with status ${res.status}`

    const err: Error & { status?: number; data?: unknown } = new Error(message)
    err.status = res.status
    err.data = data
    throw err
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null

  const fromStorage = localStorage.getItem('appyard_token')
  if (fromStorage) return fromStorage

  const match = document.cookie.match(/(?:^|;\s*)appyard_token=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}