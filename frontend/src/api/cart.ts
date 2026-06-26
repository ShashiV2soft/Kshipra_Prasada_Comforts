import { apiClient } from './client'
import type { Cart, CartItem } from '../types'

export interface AddCartItemRequest { roomTypeId: string; checkIn: string; checkOut: string; guests: number }
export interface UpdateCartItemRequest { checkIn?: string; checkOut?: string; guests?: number }

export const cartApi = {
  get: () => apiClient.get<{ data: Cart }>('/cart').then(r => r.data.data),
  addItem: (data: AddCartItemRequest) => apiClient.post<{ data: CartItem }>('/cart/items', data).then(r => r.data.data),
  updateItem: (id: string, data: UpdateCartItemRequest) => apiClient.put<{ data: CartItem }>(`/cart/items/${id}`, data).then(r => r.data.data),
  removeItem: (id: string) => apiClient.delete(`/cart/items/${id}`),
  clear: () => apiClient.delete('/cart'),
  applyCoupon: (code: string) => apiClient.post<{ data: Cart }>('/cart/coupon', { code }).then(r => r.data.data),
  removeCoupon: () => apiClient.delete<{ data: Cart }>('/cart/coupon').then(r => r.data.data),
}
