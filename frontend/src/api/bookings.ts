import { apiClient } from './client'
import type { Booking, BookingStatus, AdminBooking } from '../types'

export const bookingsApi = {
  create: () => apiClient.post<{ data: Booking }>('/bookings').then(r => r.data.data),

  getMine: (params?: { status?: BookingStatus; page?: number; pageSize?: number }) =>
    apiClient.get<{ data: { items: Booking[]; totalCount: number } }>('/bookings', { params }).then(r => r.data.data),

  getById: (id: string) => apiClient.get<{ data: Booking }>(`/bookings/${id}`).then(r => r.data.data),

  getHistory: (id: string) => apiClient.get<{ data: unknown[] }>(`/bookings/${id}/history`).then(r => r.data.data),

  cancel: (id: string, reason?: string) => apiClient.post<{ data: Booking }>(`/bookings/${id}/cancel`, { reason }).then(r => r.data.data),

  adminGetAll: (params?: { status?: BookingStatus; page?: number; pageSize?: number }) =>
    apiClient.get<{ data: AdminBooking[] }>('/bookings/admin/all', { params }).then(r => r.data.data),

  adminUpdateStatus: (id: string, status: BookingStatus, notes?: string) =>
    apiClient.put<{ data: Booking }>(`/bookings/admin/${id}/status`, { status, notes }).then(r => r.data.data),
}
