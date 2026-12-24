import { createFileRoute } from '@tanstack/react-router'
import { ResetPassword } from '@/features/auth/reset-password'

export const Route = createFileRoute('/(auth)/reset-password')({
  validateSearch: (search: Record<string, unknown>) => ({
    email: typeof search.email === 'string' ? search.email : '',
  }),
  component: ResetPasswordRoute,
})

function ResetPasswordRoute() {
  const { email } = Route.useSearch()

  return <ResetPassword email={email} />
}