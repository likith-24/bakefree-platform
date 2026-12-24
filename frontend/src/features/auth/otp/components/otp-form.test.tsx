
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { verifyEmail, resendVerificationOtp } from '@/lib/auth-api'
import { OtpForm } from './otp-form'

const navigate = vi.fn()

vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => navigate }
})

vi.mock('@/lib/auth-api', () => ({
  verifyEmail: vi.fn(),
  resendVerificationOtp: vi.fn(),
}))

describe('OtpForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    vi.mocked(verifyEmail).mockResolvedValue({
      message: 'Email verified successfully',
    })
    vi.mocked(resendVerificationOtp).mockResolvedValue({
      message: 'OTP sent successfully',
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('disables Verify until 6 digits are entered', async () => {
    const screen = await render(<OtpForm email="test@example.com" />)
    const otpInput = screen.getByLabelText(/^One-Time Password$/i)
    const verifyButton = screen.getByRole('button', { name: /^Verify$/i })

    await expect.element(verifyButton).toBeDisabled()

    await userEvent.fill(otpInput, '12345')
    await expect.element(verifyButton).toBeDisabled()

    await userEvent.fill(otpInput, '123456')
    await expect.element(verifyButton).toBeEnabled()
  })

  it('verifies the OTP and redirects to sign-in', async () => {
    vi.useFakeTimers()

    const screen = await render(<OtpForm email="test@example.com" />)

    await userEvent.fill(
      screen.getByLabelText(/^One-Time Password$/i),
      '123456'
    )
    await userEvent.click(
      screen.getByRole('button', { name: /^Verify$/i })
    )

    await vi.waitFor(() => {
      expect(verifyEmail).toHaveBeenCalledWith({
        email: 'test@example.com',
        otp: '123456',
      })
    })

    await vi.advanceTimersByTimeAsync(1200)

    expect(navigate).toHaveBeenCalledWith({ to: '/sign-in' })
  })

  it('resends the OTP to the supplied email', async () => {
    const screen = await render(<OtpForm email="test@example.com" />)

    await userEvent.click(
      screen.getByRole('button', { name: /^Resend OTP$/i })
    )

    await vi.waitFor(() => {
      expect(resendVerificationOtp).toHaveBeenCalledWith('test@example.com')
    })
  })
})
