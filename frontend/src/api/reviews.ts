import { apiClient } from './client'
import type { Review, RoomRatingSummary, PagedResult } from '../types'

export const reviewsApi = {
  create: (data: { roomTypeId: string; bookingId?: string; rating: number; comment?: string }) =>
    apiClient.post<{ data: Review }>('/reviews', data).then(r => r.data.data),

  getByRoomType: (roomTypeId: string, page = 1, pageSize = 10) =>
    apiClient.get<{ data: PagedResult<Review> }>(`/reviews/room-type/${roomTypeId}`, { params: { page, pageSize } }).then(r => r.data.data),

  getSummary: (roomTypeId: string) =>
    apiClient.get<{ data: RoomRatingSummary }>(`/reviews/room-type/${roomTypeId}/summary`).then(r => r.data.data),

  delete: (id: string) => apiClient.delete(`/reviews/${id}`),
}
