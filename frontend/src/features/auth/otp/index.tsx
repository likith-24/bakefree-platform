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
import { OtpForm } from './components/otp-form'

type OtpProps = {
  email: string
}

export function Otp({ email }: OtpProps) {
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
        '
      >
        <CardHeader className='px-5 pt-6 sm:px-7 sm:pt-7'>
          <CardTitle className='text-base tracking-tight sm:text-lg'>
            Verify your email
          </CardTitle>

          <CardDescription className='text-sm leading-6'>
            Enter the 6-digit verification code we sent to:
            <br />
            <span className='font-medium text-foreground break-all'>
              {email}
            </span>
          </CardDescription>
        </CardHeader>

        <CardContent className='px-5 sm:px-7'>
          <OtpForm email={email} />
        </CardContent>

        <CardFooter className='px-5 pb-6 sm:px-7 sm:pb-7'>
          <p className='w-full text-center text-sm text-muted-foreground'>
            Entered the wrong email?{' '}
            <Link
              to='/sign-up'
              className='font-medium underline underline-offset-4 hover:text-primary'
            >
              Go back to sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}