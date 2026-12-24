import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { getCurrentUser } from '@/lib/auth-api'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    const user = await getCurrentUser()

    if (!user) {
      throw redirect({
        to: '/sign-in',
      })
    }

    if (
      user.authProvider === 'GOOGLE' &&
      user.hasPassword === false
    ) {
      throw redirect({
        to: '/create-password',
      })
    }

    if (user.role?.trim().toUpperCase().replace(/^ROLE_/, '') !== 'ADMIN') {
      throw redirect({
        to: '/403',
      })
    }

    return {
      user,
    }
  },

  component: AuthenticatedLayout,
})
