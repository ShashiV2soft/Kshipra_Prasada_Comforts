import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { roomsApi } from '../api/rooms'
import { wishlistApi } from '../api/wishlist'
import { useAuthStore } from '../store/auth'
import Navbar from '../components/Navbar'
import RoomCard from '../components/RoomCard'

export default function Rooms() {
  const [search, setSearch] = useState('')
  const [maxGuests, setMaxGuests] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('sort')
  const [page, setPage] = useState(1)

  const { accessToken, user } = useAuthStore()
  const isLoggedIn = !!(accessToken && user)
  const queryClient = useQueryClient()

  const { data: wishlistItems = [] } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
    enabled: isLoggedIn,
  })
  const wishlistedIds = new Set(wishlistItems.map(w => w.roomTypeId))

  const wishlistToggle = useMutation({
    mutationFn: async (roomTypeId: string) => {
      if (wishlistedIds.has(roomTypeId)) await wishlistApi.remove(roomTypeId)
      else await wishlistApi.add(roomTypeId)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['rooms', search, maxGuests, maxPrice, sortBy, page],
    queryFn: () => roomsApi.getAll({
      q: search || undefined,
      maxGuests: maxGuests ? Number(maxGuests) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sortBy,
      page,
      pageSize: 12,
    }),
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="bg-[#1a3557] text-white py-10">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-2">Our Rooms</h1>
          <p className="text-blue-200">Find the perfect room for your stay</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-8 flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-48">
            <label className="block text-sm text-gray-600 mb-1">Search</label>
            <input
              type="text"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search rooms..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]"
            />
          </div>
          <div className="min-w-36">
            <label className="block text-sm text-gray-600 mb-1">Max Guests</label>
            <select value={maxGuests} onChange={e => { setMaxGuests(e.target.value); setPage(1) }}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]">
              <option value="">Any</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="4">4+</option>
              <option value="8">8+</option>
            </select>
          </div>
          <div className="min-w-36">
            <label className="block text-sm text-gray-600 mb-1">Max Price</label>
            <select value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1) }}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]">
              <option value="">Any</option>
              <option value="1000">₹1,000</option>
              <option value="2000">₹2,000</option>
              <option value="4000">₹4,000</option>
              <option value="6000">₹6,000</option>
            </select>
          </div>
          <div className="min-w-40">
            <label className="block text-sm text-gray-600 mb-1">Sort By</label>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]">
              <option value="sort">Default</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-md h-72 animate-pulse" />
            ))}
          </div>
        ) : data?.items && data.items.length > 0 ? (
          <>
            <p className="text-gray-500 text-sm mb-4">{data.totalCount} room type{data.totalCount !== 1 ? 's' : ''} found</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.items.map(room => (
                <RoomCard
                  key={room.id}
                  room={room}
                  showWishlist={isLoggedIn}
                  isWishlisted={wishlistedIds.has(room.id)}
                  onWishlistToggle={id => wishlistToggle.mutate(id)}
                />
              ))}
            </div>
            {data.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-[#1a3557] text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}>
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <div className="text-4xl mb-3">🔍</div>
            <p>No rooms found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  )
}
