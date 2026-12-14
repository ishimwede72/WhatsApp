export type AuthUser = {
  id: string
  name: string
  email: string | null
  phone: string | null
  about: string | null
  status: string
  onboardedAt: string | null
  avatarUrl: string | null
  emailVerified: boolean
  phoneVerified: boolean
}

export type AuthContext = {
  userId: string
  sessionId: string
  deviceId: string | null
  user: AuthUser
}
