'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  signOut as fbSignOut, type User,
} from 'firebase/auth'
import { useRouter, usePathname } from 'next/navigation'
import app from '@/lib/firebase'
import { isAllowed, isAdmin } from '@/lib/auth'

interface AuthCtx {
  user: User
  admin: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthCtx | null>(null)
const auth = getAuth(app)

function Spinner() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <span className="w-6 h-6 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
    </div>
  )
}

export async function googleSignIn() {
  const provider = new GoogleAuthProvider()
  await signInWithPopup(auth, provider)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    return onAuthStateChanged(auth, async u => {
      if (u && !isAllowed(u.email)) {
        await fbSignOut(auth)
        setUser(null)
      } else {
        setUser(u)
      }
      setLoading(false)
    })
  }, [])

  // Redirect unauthenticated users to /login
  useEffect(() => {
    if (loading) return
    if (!user && pathname !== '/login') router.replace('/login')
    if (user && pathname === '/login') router.replace('/')
  }, [user, loading, pathname, router])

  async function signOut() {
    await fbSignOut(auth)
    router.replace('/login')
  }

  if (loading) return <Spinner />

  // Not logged in → show login page; prevent flash of protected content
  if (!user) {
    if (pathname === '/login') return <>{children}</>
    return <Spinner />
  }

  return (
    <AuthContext.Provider value={{ user, admin: isAdmin(user.email), signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
