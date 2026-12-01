'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { clearAuthToken } from '@/lib/auth-token'

export function LogoutButton({ className = '' }: { className?: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

 async function handleLogout() {
  setLoading(true)
  try {
    await apiFetch('/auth/logout', { method: 'POST' })
  } catch {
    // Proceed with local cleanup even if token was already expired/revoked
  } finally {
    clearAuthToken()
    router.replace('/login')
    router.refresh()
    setLoading(false)
  }
}

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`inline-flex items-center justify-center rounded-md border border-slate-300 bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 ${className}`}
    >
      {loading ? 'Logging out...' : 'Log out'}
    </button>
  )
}