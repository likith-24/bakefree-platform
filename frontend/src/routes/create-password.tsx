import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { createPassword, getCurrentUser } from '@/lib/auth-api'

export const Route = createFileRoute('/create-password')({
  beforeLoad: async () => {
    const user = await getCurrentUser()

    if (!user) {
      throw redirect({
        to: '/sign-in',
      })
    }

    return {
      user,
    }
  },

  component: CreatePasswordPage,
})

function CreatePasswordPage() {
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    setError('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      await createPassword({
        password,
        confirmPassword,
      })

      setSuccess(true)

      setTimeout(() => {
        navigate({
          to: '/',
        })
      }, 1200)
    } catch (error: unknown) {
      const message = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined
      setError(message || 'Unable to create password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-8'>
      <div className='pointer-events-none absolute -left-32 -top-32 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl' />

      <div className='pointer-events-none absolute -bottom-32 -right-32 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl' />

      <div className='pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/10 blur-3xl' />

      <div className='relative z-10 w-full max-w-md'>
        <div className='rounded-2xl border border-white/10 bg-card/95 p-6 shadow-[0_0_55px_rgba(79,70,229,0.22)] backdrop-blur-xl sm:p-8'>

          <div className='mb-6 flex justify-center'>
            <div className='flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600/20 to-purple-600/20 shadow-[0_0_28px_rgba(99,102,241,0.28)]'>
              <LockKeyhole className='h-7 w-7 text-indigo-500' />
            </div>
          </div>

          <div className='mb-8 text-center'>
            <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
              Create your password
            </h1>

            <p className='mt-2 text-sm text-muted-foreground'>
              Create a password so you can also sign in using your email.
            </p>
          </div>

          {success ? (
            <div className='flex flex-col items-center justify-center py-8 text-center'>
              <div className='mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10'>
                <CheckCircle2 className='h-8 w-8 text-green-500' />
              </div>

              <h2 className='text-xl font-semibold'>
                Password created
              </h2>

              <p className='mt-2 text-sm text-muted-foreground'>
                Redirecting you to the dashboard...
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className='space-y-5'
            >
              <div className='space-y-2'>
                <label
                  htmlFor='password'
                  className='text-sm font-medium'
                >
                  Password
                </label>

                <div className='relative'>
                  <input
                    id='password'
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder='Enter your password'
                    autoComplete='new-password'
                    disabled={loading}
                    required
                    className='h-11 w-full rounded-xl border border-border/70 bg-background/80 px-3 pr-11 text-sm outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                  />

                  <button
                    type='button'
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    disabled={loading}
                    className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground'
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff className='h-5 w-5' />
                    ) : (
                      <Eye className='h-5 w-5' />
                    )}
                  </button>
                </div>

                <p className='text-xs text-muted-foreground'>
                  Password must contain at least 8 characters.
                </p>
              </div>

              <div className='space-y-2'>
                <label
                  htmlFor='confirmPassword'
                  className='text-sm font-medium'
                >
                  Confirm Password
                </label>

                <div className='relative'>
                  <input
                    id='confirmPassword'
                    type={
                      showConfirmPassword
                        ? 'text'
                        : 'password'
                    }
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(
                        event.target.value
                      )
                    }
                    placeholder='Confirm your password'
                    autoComplete='new-password'
                    disabled={loading}
                    required
                    className='h-11 w-full rounded-xl border border-border/70 bg-background/80 px-3 pr-11 text-sm outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                  />

                  <button
                    type='button'
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    disabled={loading}
                    className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground'
                    aria-label={
                      showConfirmPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className='h-5 w-5' />
                    ) : (
                      <Eye className='h-5 w-5' />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className='rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive'>
                  {error}
                </div>
              )}

              <button
                type='submit'
                disabled={loading}
                className='
                  h-11
                  w-full
                  rounded-xl
                  border-0
                  bg-gradient-to-r
                  from-blue-600
                  via-indigo-600
                  to-purple-600
                  font-semibold
                  text-white
                  shadow-[0_0_22px_rgba(79,70,229,0.28)]
                  transition-all
                  duration-300
                  hover:from-blue-500
                  hover:via-indigo-500
                  hover:to-purple-500
                  hover:shadow-[0_0_35px_rgba(139,92,246,0.42)]
                  active:scale-[0.99]
                  disabled:cursor-not-allowed
                  disabled:opacity-70
                '
              >
                {loading
                  ? 'Creating password...'
                  : 'Create Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
