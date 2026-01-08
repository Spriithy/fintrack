import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { LoginPage } from '@/components/auth/LoginPage'

export const Route = createFileRoute('/login')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token')
      if (token) {
        throw redirect({ to: '/dashboard' })
      }
    }
  },
  component: LoginRoute,
})

function LoginRoute() {
  const navigate = useNavigate()

  const handleSuccess = () => {
    navigate({ to: '/dashboard' })
  }

  return <LoginPage onSuccess={handleSuccess} />
}
