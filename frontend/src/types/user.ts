export interface User {
  id: number
  username: string
  email: string | null
  created_at: string
}

export interface AuthTokens {
  access_token: string
  token_type: string
}
