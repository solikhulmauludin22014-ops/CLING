'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function AuthListener() {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        router.push('/reset-password')
      }
    })

    // Implicit recovery hash flow used by older Supabase auth templates.
    const hash = window.location.hash
    if (hash) {
      const hashParams = new URLSearchParams(hash.substring(1))
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')
      const type = hashParams.get('type')

      if (accessToken && refreshToken && type === 'recovery') {
        supabase.auth
          .setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          .then(() => {
            window.history.replaceState(null, '', window.location.pathname)
            router.push('/reset-password')
          })
      }
    }

    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const currentPath = window.location.pathname

    if (code && currentPath !== '/auth/callback' && currentPath !== '/auth/confirm') {
      window.location.href = `/auth/callback?code=${encodeURIComponent(code)}&next=/reset-password`
    }

    const tokenHash = params.get('token_hash')
    const tokenType = params.get('type')
    if (tokenHash && tokenType && currentPath !== '/auth/confirm') {
      window.location.href = `/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=${encodeURIComponent(tokenType)}&next=/reset-password`
    }

    return () => {
      subscription.unsubscribe()
    }
  }, [router])

  return null
}
