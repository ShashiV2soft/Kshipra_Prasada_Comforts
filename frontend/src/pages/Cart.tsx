import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { cartApi } from '../api/cart'
import { bookingsApi } from '../api/bookings'
import Navbar from '../components/Navbar'

export default function Cart() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [couponCode, setCouponCode] = useState('')

  const { data: cart, isLoading } = useQuery({ queryKey: ['cart'], queryFn: cartApi.get })

  const removeItem = useMutation({
    mutationFn: cartApi.removeItem,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Item removed') },
  })

  const applyCoupon = useMutation({
    mutationFn: () => cartApi.applyCoupon(couponCode),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Coupon applied!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Invalid coupon'),
  })

  const removeCoupon = useMutation({
    mutationFn: cartApi.removeCoupon,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); setCouponCode('') },
  })

  const createBooking = useMutation({
    mutationFn: bookingsApi.create,
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: ['cart'] })
      toast.success('Booking created!')
      navigate(`/bookings/${booking.id}`)
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Booking failed'),
  })

  if (isLoading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center items-center h-64 text-gray-400">Loading cart...</div></div>

  const items = cart?.items ?? []

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Your Cart</h1>

        {items.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-4">🛒</div>
            <p className="mb-4">Your cart is empty.</p>
            <button onClick={() => navigate('/rooms')} className="bg-[#1a3557] text-white px-6 py-2 rounded-lg">Browse Rooms</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {items.map(item => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm p-4 flex gap-4">
                  <img
                    src={item.imageUrl || 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=200'}
                    alt={item.roomTypeName}
                    className="w-24 h-20 rounded-lg object-cover shrink-0"
                    onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=200' }}
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{item.roomTypeName}</h3>
                    <p className="text-sm text-gray-500">{item.checkIn} → {item.checkOut} · {item.guests} guest{item.guests !== 1 ? 's' : ''}</p>
                    <p className="text-sm text-gray-500">{item.nights} night{item.nights !== 1 ? 's' : ''} × ₹{item.pricePerNight.toLocaleString()}</p>
                    <p className="font-semibold text-[#1a3557] mt-1">₹{item.subtotal.toLocaleString()}</p>
                  </div>
                  <button onClick={() => removeItem.mutate(item.id)} className="text-red-400 hover:text-red-600 text-sm shrink-0">Remove</button>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-sm p-4">
                <h3 className="font-semibold text-gray-800 mb-3">Coupon</h3>
                {cart?.couponCode ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                    <span className="text-green-700 text-sm font-medium">{cart.couponCode} applied</span>
                    <button onClick={() => removeCoupon.mutate()} className="text-red-400 text-sm hover:text-red-600">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input value={couponCode} onChange={e => setCouponCode(e.target.value)}
                      placeholder="Enter code"
                      className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
                    <button onClick={() => applyCoupon.mutate()} disabled={!couponCode || applyCoupon.isPending}
                      className="bg-[#1a3557] text-white px-3 py-2 rounded-lg text-sm disabled:opacity-50">Apply</button>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm p-4">
                <h3 className="font-semibold text-gray-800 mb-3">Order Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₹{(cart?.subtotal ?? 0).toLocaleString()}</span>
                  </div>
                  {(cart?.discountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-₹{cart!.discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-[#1a3557] text-base border-t border-gray-100 pt-2 mt-2">
                    <span>Total</span>
                    <span>₹{(cart?.total ?? 0).toLocaleString()}</span>
                  </div>
                </div>
                <button onClick={() => createBooking.mutate()} disabled={createBooking.isPending}
                  className="w-full mt-4 bg-[#c9a84c] text-white py-3 rounded-xl font-semibold hover:bg-[#e2c06e] hover:text-gray-900 transition-colors disabled:opacity-50">
                  {createBooking.isPending ? 'Processing...' : 'Proceed to Book'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
