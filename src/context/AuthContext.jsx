
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)

  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(null)

  // Fetch authenticated user's profile
  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return null
    }

    setProfileLoading(true)
    setProfileError(null)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          user_id,
          full_name,
          member_code,
          role,
          account_status,
          created_at,
          updated_at
        `)
        .eq('user_id', userId)
        .maybeSingle()

      if (error) throw error

      setProfile(data)
      return data
    } catch (error) {
      console.error('Profile fetch error:', error)
      setProfile(null)
      setProfileError(error.message)
      return null
    } finally {
      setProfileLoading(false)
    }
  }, [])

  // Listen for authentication changes
  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return

        setSession(nextSession)
        setUser(nextSession?.user ?? null)

        if (nextSession?.user) {
          const userId = nextSession.user.id

          queueMicrotask(() => {
            if (mounted) {
              void fetchProfile(userId)
            }
          })
        } else {
          setProfile(null)
          setProfileError(null)
          setProfileLoading(false)
        }

        setLoading(false)
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  // Login
  const signIn = async (email, password) => {
    return await supabase.auth.signInWithPassword({
      email,
      password,
    })
  }

  // Registration
  const signUp = async (email, password, fullName) => {
    return await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })
  }

  // Logout
  const signOut = async () => {
    return await supabase.auth.signOut()
  }

  // Refresh profile
  const refreshProfile = async () => {
    if (!user) return null
    return await fetchProfile(user.id)
  }

  const isAdmin = profile?.role === 'admin'
  const isMember = profile?.role === 'member'

  const isActive = profile?.account_status === 'active'

  const value = {
    session,
    user,
    profile,

    loading,
    profileLoading,
    profileError,

    isAdmin,
    isMember,
    isActive,

    signIn,
    signUp,
    signOut,
    refreshProfile,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
