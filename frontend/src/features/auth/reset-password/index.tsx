import { Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { ResetPasswordForm } from './reset-password-form'

export function ResetPassword({ email }: { email: string }) {
  return (
    <AuthLayout>
      <Card className='max-w-sm gap-4 sm:min-w-sm'>
        <CardHeader>
          <CardTitle className='text-lg tracking-tight'>
            Reset Password
          </CardTitle>
          <CardDescription>
            Enter the verification code sent to your email and choose a new
            password.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ResetPasswordForm email={email} />
        </CardContent>

        <CardFooter>
          <p className='mx-auto text-center text-sm text-muted-foreground'>
            Remembered your password?{' '}
            <Link
              to='/sign-in'
              className='underline underline-offset-4 hover:text-primary'
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}