import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AuthApiError, getAuthErrorMessage, getCurrentSession, signIn, signOut } from './authApi'
import { CmsAuthContext, type AuthStatus } from './cmsAuthContext'

export default function CmsAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    getCurrentSession()
      .then(() => {
        if (active) setStatus('authenticated')
      })
      .catch((sessionError: unknown) => {
        if (!active) return

        if (sessionError instanceof AuthApiError && [401, 403].includes(sessionError.status ?? 0)) {
          setStatus('unauthenticated')
          return
        }

        setError(getAuthErrorMessage(sessionError))
        setStatus('unauthenticated')
      })

    return () => {
      active = false
    }
  }, [])

  const signInWithCredentials = useCallback(async (email: string, password: string) => {
    setStatus('signing-in')
    setError(null)

    try {
      const result = await signIn(email, password)
      setAccessToken(result.accessToken ?? null)
      setStatus('authenticated')
    } catch (signInError: unknown) {
      setError(getAuthErrorMessage(signInError))
      setStatus('unauthenticated')
    }
  }, [])

  const signOutCurrentUser = useCallback(async () => {
    const token = accessToken ?? undefined
    setAccessToken(null)
    setStatus('unauthenticated')
    setError(null)

    try {
      await signOut(token)
    } catch (signOutError: unknown) {
      setError(
        `Sesi lokal sudah ditutup, tetapi server gagal membatalkan sesi: ${getAuthErrorMessage(signOutError)}`,
      )
    }
  }, [accessToken])

  const value = useMemo(
    () => ({ status, error, accessToken, signInWithCredentials, signOutCurrentUser }),
    [status, error, accessToken, signInWithCredentials, signOutCurrentUser],
  )

  return <CmsAuthContext.Provider value={value}>{children}</CmsAuthContext.Provider>
}
