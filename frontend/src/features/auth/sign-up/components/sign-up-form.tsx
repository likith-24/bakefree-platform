import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { registerUser, loginWithGoogle } from '@/lib/auth-api'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

function GoogleIcon() {
  return (
    <svg
      className='h-5 w-5 shrink-0'
      viewBox='0 0 24 24'
      aria-hidden='true'
    >
      <path
        fill='#4285F4'
        d='M21.35 12.23c0-.79-.07-1.55-.23-2.27H12v4.3h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.42Z'
      />

      <path
        fill='#34A853'
        d='M12 21.5c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.75 9.75 0 0 0 12 21.5Z'
      />

      <path
        fill='#FBBC05'
        d='M6.54 13.59a5.86 5.86 0 0 1 0-3.18V7.88H3.3a9.75 9.75 0 0 0 0 8.24l3.24 2.53Z'
      />

      <path
        fill='#EA4335'
        d='M12 6.38c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.47 14.63 2.5 12 2.5a9.75 9.75 0 0 0-8.7 5.38l3.24 2.53C7.31 8.1 9.46 6.38 12 6.38Z'
      />
    </svg>
  )
}

const formSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters long.'),

    email: z.email({
      error: (iss) =>
        iss.input === ''
          ? 'Please enter your email.'
          : undefined,
    }),

    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.'),

    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password.'),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords don't match.",
      path: ['confirmPassword'],
    }
  )

export function SignUpForm({
  className,
  ...props
}: React.HTMLAttributes<HTMLFormElement>) {

  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),

    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(
    data: z.infer<typeof formSchema>
  ) {

    setIsLoading(true)

    try {

      await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
      })

      toast.success(
        'Account created! Check your email for the verification code.'
      )

      form.reset()

      navigate({
        to: '/otp',
        search: {
          email: data.email,
        },
      })

    } catch (error: unknown) {
      const message = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined

      toast.error(message || 'Unable to create account. Please try again.')

    } finally {

      setIsLoading(false)
    }
  }

  function handleGoogleSignup() {
    setIsLoading(true)
    loginWithGoogle()
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn(
          'mx-auto grid w-full gap-4',
          'sm:gap-5',
          className
        )}
        {...props}
      >

        <div className='mb-1 text-center sm:mb-2'>

          <div
            className='
              mx-auto
              mb-3
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-full
              bg-gradient-to-br
              from-blue-600/20
              to-purple-600/20
              shadow-[0_0_25px_rgba(99,102,241,0.25)]
              sm:h-12
              sm:w-12
            '
          >
            <UserPlus className='h-5 w-5 text-indigo-500 sm:h-6 sm:w-6' />
          </div>

          <h2 className='text-xl font-bold tracking-tight sm:text-2xl'>
            Create your account
          </h2>

          <p className='mx-auto mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm'>
            Join us and start your bakery journey
          </p>

        </div>

        <div className='grid gap-4 sm:grid-cols-2 sm:gap-5'>

          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem className='sm:col-span-2'>
                <FormLabel>Name</FormLabel>

                <FormControl>
                  <Input
                    placeholder='Enter your name'
                    autoComplete='name'
                    disabled={isLoading}
                    className='
                      h-11
                      w-full
                      rounded-xl
                      border-border/70
                      bg-background/80
                      transition-all
                      focus:border-indigo-500
                      focus:ring-2
                      focus:ring-indigo-500/20
                    '
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem className='sm:col-span-2'>
                <FormLabel>Email</FormLabel>

                <FormControl>
                  <Input
                    type='email'
                    placeholder='name@example.com'
                    autoComplete='email'
                    disabled={isLoading}
                    className='
                      h-11
                      w-full
                      rounded-xl
                      border-border/70
                      bg-background/80
                      transition-all
                      focus:border-indigo-500
                      focus:ring-2
                      focus:ring-indigo-500/20
                    '
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='password'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>

                <FormControl>
                  <PasswordInput
                    placeholder='********'
                    autoComplete='new-password'
                    disabled={isLoading}
                    className='
                      h-11
                      w-full
                      rounded-xl
                      border-border/70
                      bg-background/80
                      transition-all
                      focus:border-indigo-500
                      focus:ring-2
                      focus:ring-indigo-500/20
                    '
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='confirmPassword'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm Password</FormLabel>

                <FormControl>
                  <PasswordInput
                    placeholder='********'
                    autoComplete='new-password'
                    disabled={isLoading}
                    className='
                      h-11
                      w-full
                      rounded-xl
                      border-border/70
                      bg-background/80
                      transition-all
                      focus:border-indigo-500
                      focus:ring-2
                      focus:ring-indigo-500/20
                    '
                    {...field}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />

        </div>

        <Button
          type='submit'
          className='
            mt-1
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
          '
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className='h-5 w-5 animate-spin' />
          ) : (
            <UserPlus className='h-5 w-5' />
          )}

          Create Account
        </Button>

        <div className='relative my-1'>

          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t border-border/70' />
          </div>

          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-card px-3 text-muted-foreground'>
              Or continue with
            </span>
          </div>

        </div>

        <Button
          type='button'
          disabled={isLoading}
          onClick={handleGoogleSignup}
          className='
            relative
            h-11
            w-full
            overflow-hidden
            rounded-xl
            border-0
            bg-gradient-to-r
            from-blue-600
            via-indigo-600
            to-purple-600
            font-semibold
            text-white
            shadow-[0_0_20px_rgba(79,70,229,0.25)]
            transition-all
            duration-300
            hover:from-blue-500
            hover:via-indigo-500
            hover:to-purple-500
            hover:shadow-[0_0_32px_rgba(139,92,246,0.4)]
            active:scale-[0.99]
            disabled:cursor-not-allowed
            disabled:opacity-70
          '
        >

          <span className='pointer-events-none absolute left-1/2 top-0 h-px w-32 -translate-x-1/2 bg-white/70 blur-[1px]' />

          <span className='pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10' />

          <span className='relative z-10 flex items-center'>

            {isLoading ? (
              <Loader2 className='h-5 w-5 animate-spin' />
            ) : (
              <GoogleIcon />
            )}

          </span>

          <span className='relative z-10 ml-2'>
            Continue with Google
          </span>

        </Button>

      </form>
    </Form>
  )
}
