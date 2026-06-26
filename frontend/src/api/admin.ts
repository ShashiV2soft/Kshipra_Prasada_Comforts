import { apiClient } from './client'
import type { AdminRoomType, AdminRoom, DailyReport, AdminBooking } from '../types'

export const adminApi = {
  getRoomTypes: () => apiClient.get<{ data: AdminRoomType[] }>('/admin/roomtypes').then(r => r.data.data),

  updateRoomType: (id: string, data: {
    pricePerNight?: number; description?: string; imageUrls?: string[]
    amenities?: string[]; isActive?: boolean; sortOrder?: number
  }) => apiClient.put<{ data: AdminRoomType }>(`/admin/roomtypes/${id}`, data).then(r => r.data.data),

  addRoom: (roomTypeId: string, data: { roomName: string; roomNumber?: string; imageUrl?: string; description?: string; notes?: string }) =>
    apiClient.post<{ data: AdminRoom }>(`/admin/roomtypes/${roomTypeId}/rooms`, data).then(r => r.data.data),

  updateRoom: (id: string, data: { roomName?: string; roomNumber?: string; isActive?: boolean; imageUrl?: string; description?: string; notes?: string }) =>
    apiClient.put<{ data: AdminRoom }>(`/admin/rooms/${id}`, data).then(r => r.data.data),

  getDailyReport: (date?: string) =>
    apiClient.get<{ data: DailyReport }>('/admin/report', { params: date ? { date } : {} }).then(r => r.data.data),

  getBookings: (params?: { date?: string; search?: string; page?: number; pageSize?: number }) =>
    apiClient.get<{ data: AdminBooking[] }>('/admin/bookings', { params }).then(r => r.data.data),
}
