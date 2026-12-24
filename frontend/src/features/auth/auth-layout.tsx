
import type React from 'react'

type AuthLayoutProps = {
  children: React.ReactNode
}

function BakeFreeLogo() {
  return (
    <div className="relative flex flex-col items-center text-center">
      <div
        className="pointer-events-none absolute -inset-8 rounded-full bg-blue-600/10 blur-3xl dark:bg-purple-600/15"
        aria-hidden="true"
      />

      <div className="relative">
        <svg
          width="46"
          height="46"
          viewBox="0 0 58 58"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_0_14px_rgba(99,102,241,0.45)]"
          aria-label="BakeFree logo"
          role="img"
        >
          <path
            d="M12 44.5C17 47 41 47 46 44.5"
            stroke="#6366F1"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          <path
            d="M16 31.5C16 29.57 17.57 28 19.5 28H38.5C40.43 28 42 29.57 42 31.5V39C42 41.21 40.21 43 38 43H20C17.79 43 16 41.21 16 39V31.5Z"
            fill="url(#cakeGradient)"
            stroke="#818CF8"
            strokeWidth="1.3"
          />

          <path
            d="M16.5 31C19 33 21 33 23.5 31C26 29 28 33 30.5 31C33 29 35 33 37.5 31C39 29.8 40.5 30 41.5 31"
            stroke="#DDD6FE"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <path
            d="M29 17V27"
            stroke="#60A5FA"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          <path
            d="M29 11.5C26.4 14.7 27.4 17 29 18C30.6 17 31.6 14.7 29 11.5Z"
            fill="#A855F7"
            className="drop-shadow-[0_0_6px_rgba(168,85,247,0.9)]"
          />

          <defs>
            <linearGradient
              id="cakeGradient"
              x1="16"
              y1="28"
              x2="42"
              y2="43"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#1E3A8A" />
              <stop offset="0.5" stopColor="#4338CA" />
              <stop offset="1" stopColor="#7E22CE" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="relative mt-2 text-[28px] font-bold tracking-tight">
        <span className="text-foreground">Bake</span>
        <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
          Free
        </span>
      </div>

      <div className="relative mt-1 text-[8px] font-medium tracking-[0.25em] text-muted-foreground">
        CAKES • PASTRIES • ICE CREAMS
      </div>
    </div>
  )
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="relative min-h-svh overflow-x-hidden bg-background">
      {/* Main blue glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/5 blur-[150px] dark:bg-blue-600/15"
        aria-hidden="true"
      />

      {/* Purple glow */}
      <div
        className="pointer-events-none absolute left-[35%] top-[48%] h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/5 blur-[130px] dark:bg-purple-600/12"
        aria-hidden="true"
      />

      {/* Top ambient lighting */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-48 w-[650px] -translate-x-1/2 rounded-full bg-blue-500/5 blur-[120px] dark:bg-blue-500/10"
        aria-hidden="true"
      />

      {/* Centered authentication layout */}
      <div className="relative z-10 flex min-h-svh w-full items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-md flex-col items-center">
          {/* Branding */}
          <div className="mb-7 flex w-full justify-center sm:mb-8">
            <BakeFreeLogo />
          </div>

          {/* Authentication card */}
          <div className="w-full min-w-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
