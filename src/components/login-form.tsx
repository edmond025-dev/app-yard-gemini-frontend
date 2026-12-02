'use client'

import React, { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get('redirect')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

 async function handleSubmit(e: React.FormEvent) {
  e.preventDefault()
  setError(null)
  setLoading(true)

  try {
    const res = await apiFetch<{
      token?: string | { token?: string }
      user?: { role?: string }
    }>('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
    })

    const tokenValue = typeof res.token === 'string' ? res.token : res.token?.token
    if (tokenValue && typeof window !== 'undefined') {
      localStorage.setItem('appyard_token', tokenValue)

      const isHttps = window.location.protocol === 'https:'
      const maxAge = 60 * 60 * 24 * 7 // 7 days
      document.cookie = `appyard_token=${encodeURIComponent(tokenValue)}; path=/; max-age=${maxAge}; SameSite=Lax${isHttps ? '; Secure' : ''}`
    }

    if (redirectTarget) {
      router.push(redirectTarget)
      return
    }

    const role = res.user?.role
    if (role === 'admin') {
      router.push('/dashboard/admin')
    } else if (role === 'reviewer') {
      router.push('/dashboard/reviewer')
    } else if (role === 'developer') {
      router.push('/dashboard/developer')
    } else {
      router.push('/')
    }
  } catch (err: any) {
    const backendMessage =
      err?.data?.errors?.[0]?.message ||
      err?.response?.data?.errors?.[0]?.message ||
      err?.message ||
      'Invalid user credentials'
    setError(backendMessage)
  } finally {
    setLoading(false)
  }
}

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-medium tracking-tight">          
          <h1 className="mb-4 text-xl font-semibold">Login to your account</h1>
        </CardTitle>
        <CardDescription>
          Enter your email below to login to your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            {error && (
              <div
                suppressHydrationWarning
                className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="dev@appyard.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>

            <Field>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <a
                  href="#"
                  className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                >
                  Forgot your password?
                </a>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                suppressHydrationWarning
              />
            </Field>

            <Field>
              <Button
                type="submit"
                disabled={loading}
                className="font-medium tracking-tight"
              >
                {loading ? 'Signing in...' : 'Login'}
              </Button>
              <Button variant="outline" type="button" disabled={loading}>
                Login with Google
              </Button>
              <FieldDescription className="text-center">
                Don&apos;t have an account? <a href="/register">Sign up</a>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}

export function LoginForm() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <LoginFormContent />
    </Suspense>
  )
}

export default LoginForm