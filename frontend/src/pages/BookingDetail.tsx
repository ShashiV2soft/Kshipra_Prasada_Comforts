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
        name: 'Lodging Service',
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

          <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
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
              <button onClick={() => { if (confirm('Cancel this booking?')) cancelMutation.mutate('Guest requested') }}
                disabled={cancelMutation.isPending}
                className="flex-1 border border-red-300 text-red-600 py-2.5 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
