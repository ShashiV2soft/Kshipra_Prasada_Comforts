import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { roomsApi } from '../api/rooms'
import { cartApi } from '../api/cart'
import { reviewsApi } from '../api/reviews'
import { useAuthStore } from '../store/auth'
import Navbar from '../components/Navbar'

const addToCartSchema = z.object({
  checkIn: z.string().min(1, 'Check-in date required'),
  checkOut: z.string().min(1, 'Check-out date required'),
  guests: z.coerce.number().min(1, 'At least 1 guest required'),
}).refine(d => new Date(d.checkOut) > new Date(d.checkIn), { message: 'Check-out must be after check-in', path: ['checkOut'] })

type AddToCartForm = z.infer<typeof addToCartSchema>

export default function RoomDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { isAuthenticated, accessToken, user: authUser } = useAuthStore()
  const [activeImage, setActiveImage] = useState(0)

  const { data: room, isLoading } = useQuery({
    queryKey: ['room', slug],
    queryFn: () => roomsApi.getBySlug(slug!),
  })

  const { data: reviews } = useQuery({
    queryKey: ['reviews', room?.id],
    queryFn: () => reviewsApi.getByRoomType(room!.id),
    enabled: !!room?.id,
  })

  const { register, handleSubmit, watch, formState: { errors } } = useForm<AddToCartForm>({
    resolver: zodResolver(addToCartSchema),
    defaultValues: { guests: 1 },
  })

  const checkIn = watch('checkIn')
  const checkOut = watch('checkOut')
  const nights = checkIn && checkOut ? Math.max(0, Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000)) : 0

  const addMutation = useMutation({
    mutationFn: (data: AddToCartForm) => cartApi.addItem({ roomTypeId: room!.id, ...data }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] })
      toast.success('Added to cart!')
      navigate('/cart')
    },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to add to cart'),
  })

  const onSubmit = (data: AddToCartForm) => {
    if (!isAuthenticated && !(accessToken && authUser)) { navigate('/login'); return }
    addMutation.mutate(data)
  }

  if (isLoading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center items-center h-64 text-gray-400">Loading...</div></div>
  if (!room) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center items-center h-64 text-gray-400">Room not found.</div></div>

  const fallback = 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800'
  const images = room.imageUrls.length > 0 ? room.imageUrls : [fallback]
  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left */}
          <div className="lg:col-span-3">
            <div className="relative rounded-xl overflow-hidden h-80 mb-3">
              <img src={images[activeImage] || fallback} alt={room.name} className="w-full h-full object-cover"
                onError={e => { (e.target as HTMLImageElement).src = fallback }} />
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)}
                    className={`shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-colors ${i === activeImage ? 'border-[#c9a84c]' : 'border-transparent'}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = fallback }} />
                  </button>
                ))}
              </div>
            )}

            <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">{room.name}</h1>
              {room.averageRating > 0 && (
                <div className="flex items-center gap-1 mb-3">
                  <span className="text-[#c9a84c]">★</span>
                  <span className="font-medium">{room.averageRating}</span>
                  <span className="text-gray-400 text-sm">({room.reviewCount} review{room.reviewCount !== 1 ? 's' : ''})</span>
                </div>
              )}
              <p className="text-gray-600 mb-4">{room.description}</p>

              <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                <span>👥 Up to {room.maxGuests} guests</span>
                <span>🏠 {room.unitCount} unit{room.unitCount !== 1 ? 's' : ''} available</span>
              </div>

              {room.amenities.length > 0 && (
                <>
                  <h3 className="font-semibold text-gray-800 mb-2">Amenities</h3>
                  <div className="flex flex-wrap gap-2">
                    {room.amenities.map(a => (
                      <span key={a} className="bg-blue-50 text-[#1a3557] text-sm px-3 py-1 rounded-full">{a}</span>
                    ))}
                  </div>
                </>
              )}
            </div>

            {reviews && reviews.items.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                <h3 className="font-semibold text-gray-800 mb-4">Guest Reviews</h3>
                <div className="space-y-4">
                  {reviews.items.map(r => (
                    <div key={r.id} className="border-b border-gray-100 pb-4 last:border-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-gray-700">{r.userName}</span>
                        <span className="text-[#c9a84c] text-sm">{'★'.repeat(r.rating)}</span>
                      </div>
                      {r.comment && <p className="text-gray-600 text-sm">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right — booking card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md p-6 sticky top-6">
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-2xl font-bold text-[#1a3557]">₹{room.pricePerNight.toLocaleString()}</span>
                <span className="text-gray-400 text-sm">/night</span>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Check-in</label>
                  <input type="date" min={today} {...register('checkIn')}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
                  {errors.checkIn && <p className="text-red-500 text-xs mt-1">{errors.checkIn.message}</p>}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Check-out</label>
                  <input type="date" min={checkIn || today} {...register('checkOut')}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
                  {errors.checkOut && <p className="text-red-500 text-xs mt-1">{errors.checkOut.message}</p>}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Guests</label>
                  <select {...register('guests')}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]">
                    {Array.from({ length: room.maxGuests }, (_, i) => i + 1).map(n => (
                      <option key={n} value={n}>{n} guest{n !== 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  {errors.guests && <p className="text-red-500 text-xs mt-1">{errors.guests.message}</p>}
                </div>

                {nights > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>₹{room.pricePerNight.toLocaleString()} × {nights} night{nights !== 1 ? 's' : ''}</span>
                      <span>₹{(room.pricePerNight * nights).toLocaleString()}</span>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={addMutation.isPending}
                  className="w-full bg-[#1a3557] text-white py-3 rounded-xl font-semibold hover:bg-[#122540] transition-colors disabled:opacity-50">
                  {addMutation.isPending ? 'Adding...' : 'Add to Cart'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
