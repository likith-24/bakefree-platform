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
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  return (
    <AuthLayout>
      <div className='relative w-full'>
        {/* =====================================================
            OUTER BLUE / PURPLE GLOW
            ===================================================== */}

        <div
          className='
            pointer-events-none
            absolute
            -inset-8
            rounded-[2rem]
            bg-blue-600/5
            blur-3xl
            dark:bg-blue-600/10
          '
        />

        <div
          className='
            pointer-events-none
            absolute
            left-1/2
            top-1/2
            h-48
            w-48
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            bg-purple-600/5
            blur-[80px]
            dark:bg-purple-600/10
          '
        />

        {/* =====================================================
            SIGN IN CARD
            ===================================================== */}

        <Card
          className='
            relative
            overflow-hidden
            rounded-2xl
            border
            border-blue-500/15
            bg-card/90
            shadow-xl
            backdrop-blur-xl

            dark:border-blue-400/20
            dark:bg-black/50
            dark:shadow-[0_0_50px_rgba(37,99,235,0.12)]
          '
        >
          {/* Top neon light */}
          <div
            className='
              pointer-events-none
              absolute
              left-1/2
              top-0
              h-px
              w-32
              -translate-x-1/2
              bg-gradient-to-r
              from-transparent
              via-blue-400
              to-transparent
              shadow-[0_0_15px_rgba(59,130,246,0.8)]
            '
          />

          {/* =================================================
              HEADER
              ================================================= */}

          <CardHeader className='px-6 pb-4 pt-8 text-center'>
            <CardTitle className='text-2xl font-semibold tracking-tight'>
              Welcome back to{' '}
              <span
                className='
                  bg-gradient-to-r
                  from-blue-400
                  via-indigo-400
                  to-purple-500
                  bg-clip-text
                  text-transparent
                '
              >
                BakeFree
              </span>
            </CardTitle>

            <CardDescription className='mt-2 leading-6'>
              Sign in to continue to your account.
            </CardDescription>

            <div className='pt-1 text-sm text-muted-foreground'>
              Don't have an account?{' '}
              <Link
                to='/sign-up'
                className='
                  font-medium
                  text-blue-500
                  underline
                  underline-offset-4
                  transition-colors
                  hover:text-purple-500
                  dark:text-blue-400
                  dark:hover:text-purple-400
                '
              >
                Sign Up
              </Link>
            </div>
          </CardHeader>

          {/* =================================================
              GOOGLE AUTH
              ================================================= */}

          <CardContent className='px-6 pb-5'>
            <UserAuthForm />
          </CardContent>

          {/* =================================================
              TERMS
              ================================================= */}

          <CardFooter className='px-6 pb-7 pt-0'>
            <p className='w-full text-center text-xs leading-5 text-muted-foreground'>
              By continuing, you agree to our{' '}
              <a
                href='/terms'
                className='
                  underline
                  underline-offset-4
                  transition-colors
                  hover:text-blue-500
                  dark:hover:text-blue-400
                '
              >
                Terms of Service
              </a>{' '}
              and{' '}
              <a
                href='/privacy'
                className='
                  underline
                  underline-offset-4
                  transition-colors
                  hover:text-blue-500
                  dark:hover:text-blue-400
                '
              >
                Privacy Policy
              </a>
              .
            </p>
          </CardFooter>

          {/* Bottom ambient light */}
          <div
            className='
              pointer-events-none
              absolute
              bottom-0
              left-1/2
              h-px
              w-40
              -translate-x-1/2
              bg-gradient-to-r
              from-transparent
              via-purple-500
              to-transparent
              shadow-[0_0_20px_rgba(139,92,246,0.7)]
            '
          />
        </Card>

        {/* =====================================================
            REFLECTED GLOW UNDER CARD
            ===================================================== */}

        <div
          className='
            pointer-events-none
            mx-auto
            mt-4
            h-px
            w-1/2
            bg-gradient-to-r
            from-transparent
            via-blue-500/40
            to-transparent
            blur-sm
          '
        />
      </div>
    </AuthLayout>
  )
}
