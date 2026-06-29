import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/auth'
import Navbar from '../components/Navbar'

const profileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(8, 'At least 8 characters'),
  confirmPassword: z.string(),
  otp: z.string().length(6, 'OTP must be 6 digits'),
}).refine(d => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })

type ProfileForm = z.infer<typeof profileSchema>
type PasswordForm = z.infer<typeof passwordSchema>

export default function Profile() {
  const { user, setUser } = useAuthStore()
  const [otpSent, setOtpSent] = useState(false)

  const { register: regProfile, handleSubmit: hsProfile, formState: { errors: pErr } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: user?.firstName, lastName: user?.lastName, phone: user?.phone ?? '' },
  })

  const { register: regPass, handleSubmit: hsPass, reset: resetPass, formState: { errors: pwErr } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  const profileMutation = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (updated) => { setUser(updated); toast.success('Profile updated!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Update failed'),
  })

  const otpMutation = useMutation({
    mutationFn: authApi.requestChangePasswordOtp,
    onSuccess: () => { setOtpSent(true); toast.success('OTP sent to your email!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to send OTP'),
  })

  const passwordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => { resetPass(); setOtpSent(false); toast.success('Password changed!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Password change failed'),
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">My Profile</h1>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-700 mb-4">Personal Information</h2>
          <form onSubmit={hsProfile(d => profileMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">First Name</label>
                <input {...regProfile('firstName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
                {pErr.firstName && <p className="text-red-500 text-xs mt-1">{pErr.firstName.message}</p>}
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Last Name</label>
                <input {...regProfile('lastName')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
                {pErr.lastName && <p className="text-red-500 text-xs mt-1">{pErr.lastName.message}</p>}
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Email</label>
              <input value={user?.email} disabled className="w-full border border-gray-100 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-400" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Phone</label>
              <input {...regProfile('phone')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
            </div>
            <button type="submit" disabled={profileMutation.isPending}
              className="bg-[#1a3557] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#122540] transition-colors disabled:opacity-50">
              {profileMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-semibold text-gray-700 mb-1">Change Password</h2>
          <p className="text-xs text-gray-400 mb-4">An OTP will be sent to your registered email to verify your identity.</p>

          <form onSubmit={hsPass(d => passwordMutation.mutate({ currentPassword: d.currentPassword, newPassword: d.newPassword, otp: d.otp }))} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Current Password</label>
              <input type="password" {...regPass('currentPassword')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {pwErr.currentPassword && <p className="text-red-500 text-xs mt-1">{pwErr.currentPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">New Password</label>
              <input type="password" {...regPass('newPassword')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {pwErr.newPassword && <p className="text-red-500 text-xs mt-1">{pwErr.newPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Confirm New Password</label>
              <input type="password" {...regPass('confirmPassword')} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
              {pwErr.confirmPassword && <p className="text-red-500 text-xs mt-1">{pwErr.confirmPassword.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm text-gray-600">OTP</label>
                <button
                  type="button"
                  onClick={() => otpMutation.mutate()}
                  disabled={otpMutation.isPending}
                  className="text-xs text-[#1a3557] font-medium hover:underline disabled:opacity-50"
                >
                  {otpMutation.isPending ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP to email'}
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                {...regPass('otp')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557] tracking-widest"
              />
              {pwErr.otp && <p className="text-red-500 text-xs mt-1">{pwErr.otp.message}</p>}
              {otpSent && <p className="text-green-600 text-xs mt-1">OTP sent! Check your email. Valid for 15 minutes.</p>}
            </div>

            <button
              type="submit"
              disabled={passwordMutation.isPending || !otpSent}
              className="bg-[#1a3557] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#122540] transition-colors disabled:opacity-50"
            >
              {passwordMutation.isPending ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
