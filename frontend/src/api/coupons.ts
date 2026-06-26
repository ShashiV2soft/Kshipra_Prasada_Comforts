import { apiClient } from './client'
import type { Coupon, CouponValidation } from '../types'

export const couponsApi = {
  validate: (code: string, cartTotal: number) =>
    apiClient.post<{ data: CouponValidation }>('/coupons/validate', { code }, { params: { cartTotal } }).then(r => r.data.data),

  getAll: () => apiClient.get<{ data: Coupon[] }>('/coupons').then(r => r.data.data),

  create: (data: {
    code: string; discountType: 'Percentage' | 'Fixed'; discountValue: number
    minimumOrderAmount?: number; maxUses?: number; expiresAt?: string
  }) => apiClient.post<{ data: Coupon }>('/coupons', data).then(r => r.data.data),

  toggle: (id: string) => apiClient.patch<{ data: Coupon }>(`/coupons/${id}/toggle`).then(r => r.data.data),

  delete: (id: string) => apiClient.delete(`/coupons/${id}`),
}
