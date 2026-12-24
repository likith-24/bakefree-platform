import { z } from 'zod'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { SignIn } from '@/features/auth/sign-in'
import { getCurrentUser } from '@/lib/auth-api'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/sign-in')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) return

    if (user.authProvider === 'GOOGLE' && user.hasPassword === false) {
      throw redirect({ to: '/create-password' })
    }

    const role = user.role?.trim().toUpperCase().replace(/^ROLE_/, '')
    if (role === 'ADMIN') {
      throw redirect({ to: '/' })
    }

    throw redirect({ to: '/403' })
  },
  component: SignIn,
  validateSearch: searchSchema,
})
