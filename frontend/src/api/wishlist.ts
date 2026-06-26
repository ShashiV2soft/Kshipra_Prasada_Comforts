import { apiClient } from './client'
import type { WishlistItem } from '../types'

export const wishlistApi = {
  get: () => apiClient.get<{ data: WishlistItem[] }>('/wishlist').then(r => r.data.data),
  add: (roomTypeId: string) => apiClient.post<{ data: WishlistItem }>(`/wishlist/${roomTypeId}`).then(r => r.data.data),
  remove: (roomTypeId: string) => apiClient.delete(`/wishlist/${roomTypeId}`),
  getStatus: (roomTypeId: string) => apiClient.get<{ data: { isWishlisted: boolean } }>(`/wishlist/${roomTypeId}/status`).then(r => r.data.data.isWishlisted),
}
