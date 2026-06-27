import { apiClient } from './client'
import type { User } from '../types'

export interface LoginRequest { email: string; password: string }
export interface RegisterRequest { email: string; password: string; firstName: string; lastName: string; phone?: string }
export interface AuthResponse { user: User; accessToken: string; refreshToken: string; expiresIn: number }

export const authApi = {
  login: (data: LoginRequest) => apiClient.post<{ data: AuthResponse }>('/auth/login', data).then(r => r.data.data),
  register: (data: RegisterRequest) => apiClient.post<{ data: AuthResponse }>('/auth/register', data).then(r => r.data.data),
  logout: () => apiClient.post('/auth/logout'),
  forgotPassword: (email: string) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (data: { email: string; otp: string; newPassword: string }) => apiClient.post('/auth/reset-password', data),
  getProfile: () => apiClient.get<{ data: User }>('/profile').then(r => r.data.data),
  updateProfile: (data: { firstName: string; lastName: string; phone?: string }) => apiClient.put<{ data: User }>('/profile', data).then(r => r.data.data),
  requestChangePasswordOtp: () => apiClient.post('/profile/password/request-otp'),
  changePassword: (data: { currentPassword: string; newPassword: string; otp: string }) => apiClient.put('/profile/password', data),
}
