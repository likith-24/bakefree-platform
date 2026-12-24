
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { Loader2, LogIn, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { getPhoneLoginAvailability, loginUser, loginWithGoogle, requestPhoneLogin, verifyPhoneLogin } from '@/lib/auth-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

type UserAuthFormProps = {
  redirectTo?: string
}

type LoginResponse = {
  role?: string
  email?: string
}

const ADMIN_APP_URL = import.meta.env.VITE_ADMIN_URL ?? 'http://localhost:5175'
const CUSTOMER_APP_URL = import.meta.env.VITE_CUSTOMER_URL ?? 'http://localhost:5173'

function GoogleIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M21.35 12.23c0-.79-.07-1.55-.23-2.27H12v4.3h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.42Z"
      />
      <path
        fill="#34A853"
        d="M12 21.5c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.75 9.75 0 0 0 12 21.5Z"
      />
      <path
        fill="#FBBC05"
        d="M6.54 13.59a5.86 5.86 0 0 1 0-3.18V7.88H3.3a9.75 9.75 0 0 0 0 8.24l3.24 2.53Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.38c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.47 14.63 2.5 12 2.5a9.75 9.75 0 0 0-8.7 5.38l3.24 2.53C7.31 8.1 9.46 6.38 12 6.38Z"
      />
    </svg>
  )
}

export function UserAuthForm({
  redirectTo = '/',
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginMode, setLoginMode] = useState<'password' | 'phone'>('password')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [phoneOtp, setPhoneOtp] = useState('')
  const [phoneOtpRequested, setPhoneOtpRequested] = useState(false)
  const [smsOtpEnabled, setSmsOtpEnabled] = useState(false)

  useEffect(() => {
    getPhoneLoginAvailability().then((value) => setSmsOtpEnabled(value.smsOtpEnabled)).catch(() => setSmsOtpEnabled(false))
  }, [])

  const finishLogin = (response: LoginResponse) => {
    const role = response.role?.trim().toUpperCase().replace(/^ROLE_/, '')
    toast.success('Login successful!')
    if (role === 'ADMIN') {
      const safeRedirect = redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/'
      window.location.href = `${ADMIN_APP_URL.replace(/\/$/, '')}${safeRedirect}`
    } else if (role === 'USER') {
      window.location.href = `${CUSTOMER_APP_URL.replace(/\/$/, '')}/`
    } else {
      toast.error('Login succeeded, but the server returned an unrecognized user role.')
    }
  }

  const handleLogin = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.')
      return
    }

    setIsLoading(true)

    try {
      const response = (await loginUser({
        email: email.trim(),
        password,
      })) as LoginResponse

      finishLogin(response)
    } catch (error: unknown) {
      const message =
        typeof error === 'object' &&
        error !== null &&
        'response' in error
          ? (error as {
              response?: {
                data?: { message?: string }
              }
            }).response?.data?.message
          : undefined

      toast.error(message || 'Invalid email or password.')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePhoneLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const response = await verifyPhoneLogin(phoneNumber, phoneOtp)
      finishLogin(response)
    } catch (error: unknown) {
      const message = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined
      toast.error(message || 'The phone number or verification code is invalid.')
    } finally { setIsLoading(false) }
  }

  const handleSendPhoneCode = async () => {
    if (!phoneNumber.trim()) {
      toast.error('Enter your phone number, including country code if needed.')
      return
    }
    setIsLoading(true)
    try {
      const result = await requestPhoneLogin(phoneNumber.trim())
      setPhoneOtpRequested(true)
      toast.success(result.message || 'If this number is verified, a code has been sent.')
    } catch (error: unknown) {
      const message = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined
      toast.error(message || 'Could not request a sign-in code.')
    } finally { setIsLoading(false) }
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)

    try {
      await loginWithGoogle()
    } catch {
      setIsLoading(false)
      toast.error(
        'Unable to start Google sign-in. Please try again.'
      )
    }
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1" role="tablist" aria-label="Sign-in method">
        <Button type="button" variant={loginMode === 'password' ? 'default' : 'ghost'} onClick={() => setLoginMode('password')}>Email & password</Button>
        <Button type="button" variant={loginMode === 'phone' ? 'default' : 'ghost'} onClick={() => setLoginMode('phone')} disabled={!smsOtpEnabled} title={!smsOtpEnabled ? 'SMS sign-in is not configured yet' : undefined}><Smartphone className="mr-1 size-4" /> Phone OTP</Button>
      </div>

      {loginMode === 'phone' ? (
        <form onSubmit={handlePhoneLogin} className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="phone-number" className="text-sm font-medium">Verified Indian phone number</label>
            <Input id="phone-number" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 0000000000" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} disabled={isLoading || phoneOtpRequested} required />
          </div>
          {phoneOtpRequested ? <div className="grid gap-2"><label htmlFor="phone-otp" className="text-sm font-medium">6-digit code</label><Input id="phone-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={phoneOtp} onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} disabled={isLoading} required /></div> : null}
          {phoneOtpRequested ? <Button type="submit" className="h-11 w-full" disabled={isLoading || phoneOtp.length !== 6}>{isLoading ? <Loader2 className="animate-spin" /> : <LogIn />} Verify & Sign In</Button> : <Button type="button" className="h-11 w-full" disabled={isLoading} onClick={() => void handleSendPhoneCode()}>{isLoading ? <Loader2 className="animate-spin" /> : <Smartphone />} Send sign-in code</Button>}
          {phoneOtpRequested ? <button type="button" className="text-sm text-muted-foreground underline" onClick={() => { setPhoneOtpRequested(false); setPhoneOtp('') }} disabled={isLoading}>Use a different phone number</button> : null}
        </form>
      ) : (
      <form onSubmit={handleLogin} className="grid gap-4">
        <div className="grid gap-2">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>

          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            required
          />
        </div>

        <div className="grid gap-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>

          <PasswordInput
            id="password"
            placeholder="********"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>

        <div className="-mt-1 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-blue-600 underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          className="h-11 w-full"
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <LogIn />
          )}
          Sign In
        </Button>
      </form>
      )}

      <div className="relative my-1">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>

        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      <Button
        type="button"
        disabled={isLoading}
        onClick={handleGoogleLogin}
        className="relative h-12 w-full overflow-hidden rounded-xl border-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 font-semibold text-white shadow-[0_0_20px_rgba(79,70,229,0.25)] transition-all duration-300 hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 hover:shadow-[0_0_32px_rgba(139,92,246,0.4)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span className="pointer-events-none absolute left-1/2 top-0 h-px w-32 -translate-x-1/2 bg-white/70 blur-[1px]" />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10" />

        <span className="relative z-10 flex items-center">
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
        </span>

        <span className="relative z-10 ml-2">
          Continue with Google
        </span>
      </Button>
    </div>
  )
}
