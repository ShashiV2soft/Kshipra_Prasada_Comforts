import { apiClient } from './client'
import type { RoomType, Room, PagedResult } from '../types'

export interface RoomTypeListResponse {
  items: RoomType[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export const roomsApi = {
  getAll: (params?: {
    q?: string; maxGuests?: number; minPrice?: number; maxPrice?: number
    amenity?: string; sortBy?: string; page?: number; pageSize?: number
  }) => apiClient.get<{ data: RoomTypeListResponse }>('/room-types', { params }).then(r => r.data.data),

  getBySlug: (slug: string) => apiClient.get<{ data: RoomType }>(`/room-types/${slug}`).then(r => r.data.data),

  getRooms: (slug: string) => apiClient.get<{ data: Room[] }>(`/room-types/${slug}/rooms`).then(r => r.data.data),

  search: (term: string) => apiClient.get<{ data: RoomType[] }>(`/room-types/search/${term}`).then(r => r.data.data),
}
