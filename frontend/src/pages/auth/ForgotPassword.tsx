import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authApi } from '../../api/auth'

// ── Schemas ──────────────────────────────────────────────────────────────────
const emailSchema = z.object({ email: z.string().email('Enter a valid email address') })

const passwordSchema = z.object({
  newPassword: z.string().min(8, 'At least 8 characters required'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type EmailForm = z.infer<typeof emailSchema>
type PasswordForm = z.infer<typeof passwordSchema>
type Step = 'email' | 'otp' | 'password' | 'done'

const OTP_LENGTH = 6

// ── Step indicator ────────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: Step }) {
  const steps: Array<{ key: Step; label: string }> = [
    { key: 'email', label: 'Email' },
    { key: 'otp', label: 'Verify OTP' },
    { key: 'password', label: 'New Password' },
  ]
  const activeIndex = steps.findIndex(s => s.key === current)

  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((s, i) => {
        const done = i < activeIndex || current === 'done'
        const active = s.key === current

        return (
          <div key={s.key} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors
                ${done ? 'bg-[#c9a84c] text-white' : active ? 'bg-[#1a3557] text-white' : 'bg-gray-100 text-gray-400'}`}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`text-xs ${active ? 'text-[#1a3557] font-medium' : 'text-gray-400'}`}>{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-16 h-0.5 mb-4 mx-1 transition-colors ${i < activeIndex ? 'bg-[#c9a84c]' : 'bg-gray-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── OTP input boxes ───────────────────────────────────────────────────────────
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  const handleChange = (index: number, char: string) => {
    const digit = char.replace(/\D/g, '').slice(-1)
    const next = value.split('')
    next[index] = digit
    const updated = next.join('')
    onChange(updated)
    if (digit && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus()
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    onChange(pasted.padEnd(OTP_LENGTH, '').slice(0, OTP_LENGTH))
    const lastFilled = Math.min(pasted.length, OTP_LENGTH - 1)
    inputs.current[lastFilled]?.focus()
  }

  useEffect(() => { inputs.current[0]?.focus() }, [])

  return (
    <div className="flex gap-2 justify-center" onPaste={handlePaste}>
      {Array.from({ length: OTP_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={el => { inputs.current[i] = el }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] ?? ''}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          className={`w-11 h-12 text-center text-lg font-bold border-2 rounded-lg focus:outline-none transition-colors
            ${value[i] ? 'border-[#1a3557] bg-blue-50' : 'border-gray-200 focus:border-[#1a3557]'}`}
        />
      ))}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const [resendCountdown, setResendCountdown] = useState(0)

  const { register, handleSubmit, formState: { errors } } = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
  })

  const { register: regPwd, handleSubmit: hsPwd, formState: { errors: pwdErrors } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  // Start resend countdown
  const startCountdown = () => {
    setResendCountdown(60)
    const timer = setInterval(() => {
      setResendCountdown(c => {
        if (c <= 1) { clearInterval(timer); return 0 }
        return c - 1
      })
    }, 1000)
  }

  // Step 1 — send OTP
  const sendOtpMutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => {
      setStep('otp')
      startCountdown()
      toast.success(`OTP sent to ${email}`)
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to send OTP'),
  })

  // Step 2 — resend OTP
  const resendOtpMutation = useMutation({
    mutationFn: () => authApi.forgotPassword(email),
    onSuccess: () => {
      startCountdown()
      setOtp('')
      setOtpError('')
      toast.success('New OTP sent')
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to resend OTP'),
  })

  // Step 3 — reset password (OTP + new password combined in single API call)
  const resetMutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => {
      setStep('done')
      toast.success('Password reset successfully!')
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Reset failed'),
  })

  const handleEmailSubmit = handleSubmit(d => {
    setEmail(d.email)
    sendOtpMutation.mutate(d.email)
  })

  const handleOtpNext = () => {
    if (otp.length < OTP_LENGTH) {
      setOtpError('Enter the complete 6-digit OTP')
      return
    }
    setOtpError('')
    setStep('password')
  }

  const handlePasswordSubmit = hsPwd(d => {
    resetMutation.mutate({ email, otp, newPassword: d.newPassword })
  })

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">

        {step !== 'done' && (
          <>
            <div className="text-center mb-2">
              <div className="text-4xl mb-2">🔑</div>
              <h1 className="text-2xl font-bold text-[#1a3557]">Reset Password</h1>
            </div>
            <StepIndicator current={step} />
          </>
        )}

        {/* ── Step 1: Email ── */}
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} className="space-y-5">
            <p className="text-sm text-gray-500 text-center -mt-4 mb-4">
              Enter your registered email and we'll send a 6-digit OTP.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                autoComplete="email"
                {...register('email')}
                placeholder="you@example.com"
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <button
              type="submit"
              disabled={sendOtpMutation.isPending}
              className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50"
            >
              {sendOtpMutation.isPending ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {/* ── Step 2: OTP verification ── */}
        {step === 'otp' && (
          <div className="space-y-5">
            <p className="text-sm text-gray-500 text-center -mt-4 mb-2">
              Enter the 6-digit OTP sent to <span className="font-medium text-[#1a3557]">{email}</span>
            </p>

            <OtpInput value={otp} onChange={v => { setOtp(v); setOtpError('') }} />
            {otpError && <p className="text-red-500 text-xs text-center">{otpError}</p>}

            <button
              onClick={handleOtpNext}
              disabled={otp.length < OTP_LENGTH}
              className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50"
            >
              Verify OTP
            </button>

            <div className="flex items-center justify-between text-sm">
              <button
                onClick={() => { setStep('email'); setOtp(''); setOtpError('') }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ← Change email
              </button>
              {resendCountdown > 0 ? (
                <span className="text-gray-400">Resend in {resendCountdown}s</span>
              ) : (
                <button
                  onClick={() => resendOtpMutation.mutate()}
                  disabled={resendOtpMutation.isPending}
                  className="text-[#1a3557] font-medium hover:text-[#c9a84c] transition-colors disabled:opacity-50"
                >
                  {resendOtpMutation.isPending ? 'Sending...' : 'Resend OTP'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── Step 3: New password ── */}
        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <p className="text-sm text-gray-500 text-center -mt-4 mb-4">
              Choose a strong new password for your account.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <input
                type="password"
                autoComplete="new-password"
                {...regPwd('newPassword')}
                placeholder="At least 8 characters"
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]"
              />
              {pwdErrors.newPassword && <p className="text-red-500 text-xs mt-1">{pwdErrors.newPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <input
                type="password"
                autoComplete="new-password"
                {...regPwd('confirmPassword')}
                placeholder="Repeat your new password"
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]"
              />
              {pwdErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">{pwdErrors.confirmPassword.message}</p>}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="flex-1 border border-gray-200 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={resetMutation.isPending}
                className="flex-1 bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50"
              >
                {resetMutation.isPending ? 'Resetting...' : 'Set Password'}
              </button>
            </div>
          </form>
        )}

        {/* ── Done ── */}
        {step === 'done' && (
          <div className="text-center py-4">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">✅</span>
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Password Reset!</h2>
            <p className="text-gray-500 text-sm mb-6">
              Your password has been reset successfully. You can now sign in with your new password.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors"
            >
              Sign In
            </button>
          </div>
        )}

        {step !== 'done' && (
          <p className="text-center text-sm text-gray-400 mt-6">
            Remember your password?{' '}
            <Link to="/login" className="text-[#1a3557] hover:text-[#c9a84c] transition-colors font-medium">Sign in</Link>
          </p>
        )}
      </div>
    </div>
  )
}
