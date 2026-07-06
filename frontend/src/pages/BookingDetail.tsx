import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { bookingsApi } from '../api/bookings'
import { paymentsApi } from '../api/payments'
import Navbar from '../components/Navbar'
import BookingStatusBadge from '../components/BookingStatusBadge'

declare global { interface Window { Razorpay: any } }

export default function BookingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')

  const { data: booking, isLoading } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingsApi.getById(id!),
  })

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => bookingsApi.cancel(id!, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['booking', id] }); toast.success('Booking cancelled') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to cancel'),
  })

  const payMutation = useMutation({
    mutationFn: () => paymentsApi.createOrder(id!),
    onSuccess: (order) => {
      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'Kshipra Prasada comforts',
        description: `Booking ${booking?.bookingNumber}`,
        handler: async (response: any) => {
          try {
            await paymentsApi.verify({ ...response, bookingId: id! })
            qc.invalidateQueries({ queryKey: ['booking', id] })
            toast.success('Payment successful!')
          } catch {
            toast.error('Payment verification failed')
          }
        },
      })
      rzp.open()
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Payment failed'),
  })

  function openCancelModal() {
    setCancelReason('')
    setShowCancelModal(true)
  }

  function closeCancelModal() {
    setShowCancelModal(false)
    setCancelReason('')
  }

  function confirmCancel() {
    cancelMutation.mutate(cancelReason.trim() || 'Guest requested')
    setShowCancelModal(false)
    setCancelReason('')
  }

  if (isLoading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center items-center h-64 text-gray-400">Loading...</div></div>
  if (!booking) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center items-center h-64 text-gray-400">Booking not found.</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => navigate('/bookings')} className="text-gray-400 hover:text-gray-600 text-sm mb-4">← Back to Bookings</button>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-800">{booking.bookingNumber}</h1>
              <p className="text-sm text-gray-400">{new Date(booking.createdAt).toLocaleDateString()}</p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 text-sm">
            <div><span className="text-gray-400">Check-in</span><p className="font-medium">{booking.checkIn}</p></div>
            <div><span className="text-gray-400">Check-out</span><p className="font-medium">{booking.checkOut}</p></div>
            <div><span className="text-gray-400">Guest</span><p className="font-medium">{booking.guestName}</p></div>
            <div><span className="text-gray-400">Email</span><p className="font-medium">{booking.guestEmail}</p></div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-700 mb-3">Rooms Booked</h3>
            {booking.items.map(item => (
              <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0 text-sm">
                <div>
                  <p className="font-medium text-gray-700">{item.roomTypeName}</p>
                  <p className="text-gray-400">{item.roomName} · {item.nights} night{item.nights !== 1 ? 's' : ''} · {item.guests} guest{item.guests !== 1 ? 's' : ''}</p>
                </div>
                <span className="font-medium">₹{item.subtotal.toLocaleString()}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-4 space-y-1 text-sm">
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{booking.subtotal.toLocaleString()}</span></div>
            {booking.discountAmount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{booking.discountAmount.toLocaleString()}</span></div>}
            <div className="flex justify-between font-bold text-[#1a3557] text-base"><span>Total</span><span>₹{booking.total.toLocaleString()}</span></div>
          </div>

          <div className="flex gap-3 mt-6">
            {booking.status === 'Pending' && booking.paymentStatus === 'Pending' && (
              <button onClick={() => payMutation.mutate()} disabled={payMutation.isPending}
                className="flex-1 bg-[#c9a84c] text-white py-2.5 rounded-lg font-semibold hover:bg-[#e2c06e] hover:text-gray-900 transition-colors disabled:opacity-50">
                Pay Now
              </button>
            )}
            {['Pending', 'Confirmed'].includes(booking.status) && (
              <button onClick={openCancelModal} disabled={cancelMutation.isPending}
                className="flex-1 border border-red-300 text-red-600 py-2.5 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      </div>

      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-800">Cancel Booking</h2>
                <p className="text-sm text-gray-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-3">Please provide a reason for cancelling <span className="font-semibold">{booking.bookingNumber}</span>:</p>

            <textarea
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              placeholder="Enter cancellation reason (required)..."
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none mb-4"
            />

            <div className="flex gap-3">
              <button
                onClick={closeCancelModal}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Go Back
              </button>
              <button
                onClick={confirmCancel}
                disabled={!cancelReason.trim() || cancelMutation.isPending}
                className="flex-1 bg-red-500 text-white py-2.5 rounded-lg font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
