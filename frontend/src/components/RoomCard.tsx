import { Link } from 'react-router-dom'
import type { RoomType } from '../types'

interface Props {
  room: RoomType
  showWishlist?: boolean
  onWishlistToggle?: (id: string) => void
  isWishlisted?: boolean
}

export default function RoomCard({ room, showWishlist, onWishlistToggle, isWishlisted }: Props) {
  const imageUrl = room.imageUrls[0] || 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600'

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow group">
      <div className="relative h-48 overflow-hidden">
        <img
          src={imageUrl}
          alt={room.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600' }}
        />
        {showWishlist && onWishlistToggle && (
          <button
            onClick={(e) => { e.preventDefault(); onWishlistToggle(room.id) }}
            className="absolute top-3 right-3 bg-white rounded-full p-1.5 shadow-md hover:scale-110 transition-transform"
          >
            <span className="text-lg">{isWishlisted ? '❤️' : '🤍'}</span>
          </button>
        )}
        <div className="absolute bottom-3 left-3 bg-[#1a3557] text-white text-xs px-2 py-1 rounded-full">
          {room.unitCount} unit{room.unitCount !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-gray-800 text-lg">{room.name}</h3>
          <div className="text-right">
            <div className="text-[#1a3557] font-bold">₹{room.pricePerNight.toLocaleString()}</div>
            <div className="text-gray-400 text-xs">/night</div>
          </div>
        </div>

        {room.averageRating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <span className="text-[#c9a84c]">★</span>
            <span className="text-sm font-medium">{room.averageRating}</span>
            <span className="text-gray-400 text-xs">({room.reviewCount} review{room.reviewCount !== 1 ? 's' : ''})</span>
          </div>
        )}

        <p className="text-gray-500 text-sm mb-3 line-clamp-2">{room.description}</p>

        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">Up to {room.maxGuests} guest{room.maxGuests !== 1 ? 's' : ''}</span>
          <Link
            to={`/rooms/${room.slug}`}
            className="bg-[#1a3557] text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-[#122540] transition-colors"
          >
            View Details
          </Link>
        </div>

        {room.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {room.amenities.slice(0, 3).map(a => (
              <span key={a} className="bg-blue-50 text-[#1a3557] text-xs px-2 py-0.5 rounded-full">{a}</span>
            ))}
            {room.amenities.length > 3 && (
              <span className="text-gray-400 text-xs px-1">+{room.amenities.length - 3} more</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
