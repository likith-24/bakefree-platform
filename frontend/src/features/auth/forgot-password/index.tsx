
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
import { ForgotPasswordForm } from './components/forgot-password-form'

export function ForgotPassword() {
  return (
    <AuthLayout>
      <Card className="mx-auto w-full max-w-md gap-0 overflow-hidden rounded-2xl border shadow-xl">
        <CardHeader className="space-y-3 px-6 pb-5 pt-8 text-center sm:px-8">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Forgot password?
          </CardTitle>

          <CardDescription className="mx-auto max-w-sm text-sm leading-6">
            Enter your registered email address and we&apos;ll send
            you a one-time password to reset your password.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 pb-6 sm:px-8">
          <ForgotPasswordForm />
        </CardContent>

        <CardFooter className="justify-center border-t px-6 py-5 sm:px-8">
          <p className="text-center text-sm text-muted-foreground">
            Remember your password?{' '}
            <Link
              to="/sign-in"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
