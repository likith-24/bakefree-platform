import axios from 'axios'

const rawApiUrl = (
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  'http://localhost:8080/api'
).replace(/\/+$/, '')
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`
const API_ORIGIN = API_URL.replace(/\/api\/?$/i, '')

const api = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 15000 })
api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase()
  if (!['get', 'head', 'options'].includes(method) && !config.headers['X-XSRF-TOKEN']) {
    const { data } = await api.get<{ token: string }>('/auth/csrf')
    config.headers['X-XSRF-TOKEN'] = data.token
  }
  return config
})

export type CurrentUser = {
  id: string
  googleId?: string
  name: string
  email: string
  profilePicture?: string
  role: string
  authProvider?: string
  hasPassword?: boolean
  emailVerified?: boolean
  phoneNumber?: string | null
  phoneVerified?: boolean
  smsOtpEnabled?: boolean
  createdAt?: string
  updatedAt?: string
}

export type RegisterData = {
  name: string
  email: string
  password: string
}

export type LoginData = {
  email: string
  password: string
}

export type CreatePasswordData = {
  password: string
  confirmPassword: string
}

export type VerifyEmailData = {
  email: string
  otp: string
}

export type ResetPasswordData = {
  email: string
  otp: string
  password: string
  confirmPassword: string
}

export async function registerUser(
  data: RegisterData
): Promise<CurrentUser> {
  const response = await api.post<CurrentUser>(
    '/auth/register',
    data,
  )

  return response.data
}

export async function loginUser(
  data: LoginData
): Promise<CurrentUser> {
  const response = await api.post<CurrentUser>(
    '/auth/login',
    data,
  )

  return response.data
}

export async function createPassword(
  data: CreatePasswordData
): Promise<CurrentUser> {
  const response = await api.post<CurrentUser>(
    '/auth/create-password',
    data,
  )

  return response.data
}

export async function verifyEmail(
  data: VerifyEmailData
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    '/auth/verify-email',
    data,
  )

  return response.data
}

export async function resendVerificationOtp(
  email: string
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    '/auth/resend-verification',
    { email },
  )

  return response.data
}

export async function requestPasswordReset(
  email: string
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    '/auth/forgot-password',
    { email },
  )

  return response.data
}

export async function resetPassword(
  data: ResetPasswordData
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    '/auth/reset-password',
    data,
  )

  return response.data
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const response = await api.get<CurrentUser>('/auth/me')

    return response.data
  } catch {
    return null
  }
}

export async function getPhoneLoginAvailability(): Promise<{ smsOtpEnabled: boolean }> {
  const { data } = await api.get<{ smsOtpEnabled: boolean }>('/auth/phone/availability')
  return data
}

export async function requestPhoneLogin(phoneNumber: string): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>('/auth/phone/login/request', { phoneNumber })
  return data
}

export async function verifyPhoneLogin(phoneNumber: string, otp: string): Promise<CurrentUser> {
  const { data } = await api.post<CurrentUser>('/auth/phone/login/verify', { phoneNumber, otp })
  return data
}

export function loginWithGoogle(): void {
  window.location.href = `${API_ORIGIN}/oauth2/authorization/google`
}

export async function logoutCurrentSession(): Promise<void> {
  await api.post('/auth/logout')
}

export function logoutFromGoogle(): void {
  window.location.href = `${API_ORIGIN}/logout`
}
