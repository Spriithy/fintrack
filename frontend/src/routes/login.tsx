import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { LoginPage } from '@/components/auth/LoginPage'

export const Route = createFileRoute('/login')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token')
      if (token) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/dashboard' })
      }
    }
  },
  component: LoginRoute,
})

function LoginRoute() {
  const navigate = useNavigate()

  const handleSuccess = () => {
    void navigate({ to: '/dashboard' })
  }

  return <LoginPage onSuccess={handleSuccess} />
}
