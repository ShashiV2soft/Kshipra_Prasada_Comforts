import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { bookingsApi } from '../api/bookings'
import Navbar from '../components/Navbar'
import BookingStatusBadge from '../components/BookingStatusBadge'
import type { BookingStatus } from '../types'

const STATUS_OPTIONS: Array<{ value: BookingStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'CheckedIn', label: 'Checked In' },
  { value: 'CheckedOut', label: 'Checked Out' },
  { value: 'Cancelled', label: 'Cancelled' },
]

export default function Bookings() {
  const [status, setStatus] = useState<BookingStatus | ''>('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', status, page],
    queryFn: () => bookingsApi.getMine({ status: status || undefined, page, pageSize: 10 }),
  })

  const bookings = data?.items ?? []
  const total = data?.totalCount ?? 0

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">My Bookings</h1>

        <div className="flex gap-2 mb-6 flex-wrap">
          {STATUS_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => { setStatus(opt.value); setPage(1) }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${status === opt.value ? 'bg-[#1a3557] text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
              {opt.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-white rounded-xl shadow-sm h-24 animate-pulse" />)}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-4xl mb-3">📋</div>
            <p>No bookings found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map(b => (
              <Link key={b.id} to={`/bookings/${b.id}`} className="block bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-800">{b.bookingNumber}</span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="text-sm text-gray-500">
                      {b.checkIn} → {b.checkOut} · {b.items?.length ?? 0} room{(b.items?.length ?? 0) !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#1a3557]">₹{b.total.toLocaleString()}</div>
                    <div className="text-xs text-gray-400">{new Date(b.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </Link>
            ))}
            {total > 10 && (
              <div className="flex justify-center gap-2 mt-4">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1 rounded-lg bg-white text-gray-700 text-sm disabled:opacity-40">Prev</button>
                <span className="px-3 py-1 text-sm text-gray-600">Page {page}</span>
                <button onClick={() => setPage(p => p + 1)} disabled={bookings.length < 10}
                  className="px-3 py-1 rounded-lg bg-white text-gray-700 text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
