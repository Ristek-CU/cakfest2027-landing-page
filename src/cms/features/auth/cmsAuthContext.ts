import { createContext } from 'react'

export type AuthStatus = 'checking' | 'unauthenticated' | 'signing-in' | 'authenticated'

export type CmsAuthContextValue = {
  status: AuthStatus
  error: string | null
  accessToken: string | null
  signInWithCredentials: (email: string, password: string) => Promise<void>
  signOutCurrentUser: () => Promise<void>
}

export const CmsAuthContext = createContext<CmsAuthContextValue | null>(null)
