'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { clearAuthToken, getAuthToken } from '@/lib/auth-token'

export function AuthGuard({
  requiredRole,
  children,
}: {
  requiredRole?: string
  children: React.ReactNode
}) {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    let active = true

    async function verifySession() {
      const token = getAuthToken()
      if (!token) {
        if (active) setAuthorized(false)
        router.replace('/login')
        return
      }

      try {
        const me = await apiFetch<{ user?: { role?: string }; role?: string }>('/auth/me')
        const role = me.user?.role ?? me.role
        if (requiredRole && role && role !== requiredRole) {
          if (active) setAuthorized(false)
          router.replace('/login')
          return
        }
        if (active) setAuthorized(true)
      } catch {
        clearAuthToken()
        if (active) setAuthorized(false)
        router.replace('/login')
      }
    }

    verifySession()

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted || !getAuthToken()) {
        verifySession()
      }
    }

    window.addEventListener('pageshow', handlePageShow)
    return () => {
      active = false
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [router, requiredRole])

  if (!authorized) {
    return null
  }

  return <>{children}</>
}