import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { wishlistApi } from '../api/wishlist'
import Navbar from '../components/Navbar'

export default function Wishlist() {
  const queryClient = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
  })

  const removeMutation = useMutation({
    mutationFn: (roomTypeId: string) => wishlistApi.remove(roomTypeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="bg-[#1a3557] text-white py-10">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-2">My Wishlist</h1>
          <p className="text-blue-200">Rooms you've saved for later</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-md h-72 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🤍</div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No saved rooms yet</h2>
            <p className="text-gray-500 mb-6">Browse our rooms and save your favourites.</p>
            <Link to="/rooms" className="bg-[#1a3557] text-white px-6 py-2.5 rounded-lg font-medium hover:bg-[#122540] transition-colors">
              Browse Rooms
            </Link>
          </div>
        ) : (
          <>
            <p className="text-gray-500 text-sm mb-4">{items.length} saved room{items.length !== 1 ? 's' : ''}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map(item => (
                <div key={item.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow group">
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600'}
                      alt={item.roomTypeName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600' }}
                    />
                    <button
                      onClick={() => removeMutation.mutate(item.roomTypeId)}
                      disabled={removeMutation.isPending}
                      className="absolute top-3 right-3 bg-white rounded-full p-1.5 shadow-md hover:scale-110 transition-transform disabled:opacity-60"
                      title="Remove from wishlist"
                    >
                      <span className="text-lg">❤️</span>
                    </button>
                  </div>

                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-gray-800 text-lg">{item.roomTypeName}</h3>
                      <div className="text-right">
                        <div className="text-[#1a3557] font-bold">₹{item.pricePerNight.toLocaleString()}</div>
                        <div className="text-gray-400 text-xs">/night</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <span className="text-xs text-gray-500">Up to {item.maxGuests} guest{item.maxGuests !== 1 ? 's' : ''}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => removeMutation.mutate(item.roomTypeId)}
                          disabled={removeMutation.isPending}
                          className="flex items-center gap-1 text-red-500 hover:text-red-700 text-sm font-medium transition-colors disabled:opacity-50 border border-red-400 hover:border-red-600 rounded px-2 py-1"
                          title="Remove from wishlist"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Remove
                        </button>
                        <Link
                          to={`/rooms/${item.roomTypeSlug}`}
                          className="bg-[#1a3557] text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-[#122540] transition-colors"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
