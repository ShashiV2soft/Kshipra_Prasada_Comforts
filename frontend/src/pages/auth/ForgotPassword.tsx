import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authApi } from '../../api/auth'

const emailSchema = z.object({ email: z.string().email() })
const resetSchema = z.object({
  email: z.string().email(),
  otp: z.string().min(4, 'OTP required'),
  newPassword: z.string().min(8),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] })

type EmailForm = z.infer<typeof emailSchema>
type ResetForm = z.infer<typeof resetSchema>

export default function ForgotPassword() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email')
  const [email, setEmail] = useState('')

  const { register: regEmail, handleSubmit: hsEmail, formState: { errors: emailErr } } = useForm<EmailForm>({ resolver: zodResolver(emailSchema) })
  const { register: regReset, handleSubmit: hsReset, formState: { errors: resetErr } } = useForm<ResetForm>({ resolver: zodResolver(resetSchema), defaultValues: { email } })

  const forgotMutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => { setStep('reset'); toast.success('Check your email for the OTP') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Request failed'),
  })

  const resetMutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => { setStep('done'); toast.success('Password reset successfully!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Reset failed'),
  })

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🔑</div>
          <h1 className="text-2xl font-bold text-[#1a3557]">Reset Password</h1>
        </div>

        {step === 'email' && (
          <form onSubmit={hsEmail(d => { setEmail(d.email); forgotMutation.mutate(d.email) })} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Email Address</label>
              <input type="email" {...regEmail('email')} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {emailErr.email && <p className="text-red-500 text-xs mt-1">{emailErr.email.message}</p>}
            </div>
            <button type="submit" disabled={forgotMutation.isPending}
              className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50">
              {forgotMutation.isPending ? 'Sending...' : 'Send Reset OTP'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={hsReset(d => resetMutation.mutate({ email, otp: d.otp, newPassword: d.newPassword }))} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">OTP</label>
              <input {...regReset('otp')} placeholder="Enter OTP from email" className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {resetErr.otp && <p className="text-red-500 text-xs mt-1">{resetErr.otp.message}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">New Password</label>
              <input type="password" {...regReset('newPassword')} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {resetErr.newPassword && <p className="text-red-500 text-xs mt-1">{resetErr.newPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Confirm Password</label>
              <input type="password" {...regReset('confirmPassword')} className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {resetErr.confirmPassword && <p className="text-red-500 text-xs mt-1">{resetErr.confirmPassword.message}</p>}
            </div>
            <button type="submit" disabled={resetMutation.isPending}
              className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50">
              {resetMutation.isPending ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center">
            <div className="text-5xl mb-4">✅</div>
            <p className="text-gray-600 mb-4">Your password has been reset successfully.</p>
            <Link to="/login" className="bg-[#1a3557] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#122540] transition-colors">Sign In</Link>
          </div>
        )}

        <p className="text-center text-sm text-gray-500 mt-6">
          <Link to="/login" className="text-[#1a3557] hover:text-[#c9a84c] transition-colors">← Back to Login</Link>
        </p>
      </div>
    </div>
  )
}
