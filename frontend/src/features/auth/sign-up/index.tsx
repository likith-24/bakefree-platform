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
import { SignUpForm } from './components/sign-up-form'

export function SignUp() {
  return (
    <AuthLayout>
      <Card
        className='
          mx-auto
          w-full
          max-w-md
          gap-4
          border-white/10
          bg-card/95
          shadow-[0_0_55px_rgba(79,70,229,0.18)]
          backdrop-blur-xl
          sm:max-w-lg
          lg:max-w-2xl
          xl:max-w-3xl
        '
      >
        <CardHeader className='px-5 pt-6 sm:px-7 sm:pt-7 lg:px-8 lg:pt-8'>
          <CardTitle className='text-lg tracking-tight sm:text-xl'>
            Create an account
          </CardTitle>

          <CardDescription className='text-sm leading-6'>
            Enter your email and password to create an account.
            <br />

            <span>
              Already have an account?{' '}
              <Link
                to='/sign-in'
                className='font-medium underline underline-offset-4 transition-colors hover:text-primary'
              >
                Sign In
              </Link>
            </span>
          </CardDescription>
        </CardHeader>

        <CardContent className='px-5 pb-5 sm:px-7 sm:pb-7 lg:px-8 lg:pb-8'>
          <SignUpForm />
        </CardContent>

        <CardFooter className='px-5 pb-6 sm:px-7 sm:pb-7 lg:px-8 lg:pb-8'>
          <p className='mx-auto max-w-2xl px-2 text-center text-xs leading-5 text-muted-foreground sm:text-sm'>
            By creating an account, you agree to our{' '}
            <a
              href='/terms'
              className='underline underline-offset-4 transition-colors hover:text-primary'
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href='/privacy'
              className='underline underline-offset-4 transition-colors hover:text-primary'
            >
              Privacy Policy
            </a>
            .
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}