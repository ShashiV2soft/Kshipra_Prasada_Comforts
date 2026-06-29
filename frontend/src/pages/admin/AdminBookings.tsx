import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { bookingsApi } from '../../api/bookings'
import { adminApi } from '../../api/admin'
import BookingStatusBadge from '../../components/BookingStatusBadge'
import type { BookingStatus } from '../../types'

const STATUS_OPTIONS: BookingStatus[] = ['Pending', 'Confirmed', 'CheckedIn', 'CheckedOut', 'Cancelled', 'NoShow']

export default function AdminBookings() {
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['admin', 'bookings', search, date, page],
    queryFn: () => adminApi.getBookings({ search: search || undefined, date: date || undefined, page, pageSize: 20 }),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: BookingStatus; notes?: string }) =>
      bookingsApi.adminUpdateStatus(id, status, notes),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'bookings'] }); toast.success('Status updated') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Update failed'),
  })

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Manage Bookings</h1>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search by booking # or guest..."
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
        <input type="date" value={date} onChange={e => { setDate(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="bg-white rounded-lg h-16 animate-pulse" />)}</div>
      ) : !bookings || bookings.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No bookings found.</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Booking #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Guest</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Check-in</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {bookings.map(b => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-[#1a3557]">{b.bookingNumber}</td>
                  <td className="px-4 py-3">
                    <div>{b.guestName}</div>
                    <div className="text-gray-400 text-xs">{b.guestEmail}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{b.checkIn}</td>
                  <td className="px-4 py-3"><BookingStatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right font-medium">₹{b.total.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center">
                    <select
                      defaultValue={b.status}
                      onChange={e => statusMutation.mutate({ id: b.id, status: e.target.value as BookingStatus })}
                      className="border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#1a3557]">
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
