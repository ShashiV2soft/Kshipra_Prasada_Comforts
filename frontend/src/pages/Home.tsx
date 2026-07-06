import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { roomsApi } from '../api/rooms'
import Navbar from '../components/Navbar'
import RoomCard from '../components/RoomCard'

export default function Home() {
  const { data } = useQuery({
    queryKey: ['rooms', 'featured'],
    queryFn: () => roomsApi.getAll({ pageSize: 4, sortBy: 'sort' }),
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <div className="relative bg-[#1a3557] text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a3557] to-[#0d1f35] opacity-90" />
        <div className="relative max-w-7xl mx-auto px-4 py-24 sm:py-32 flex flex-col items-center text-center gap-6">
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight">
            Your Perfect Stay <span className="text-[#c9a84c]">Awaits</span>
          </h1>
          <p className="text-xl text-blue-200 max-w-2xl">
            From cozy single rooms to spacious family suites — comfort and elegance at every price point.
          </p>
          <Link
            to="/rooms"
            className="bg-[#c9a84c] text-white px-8 py-3 rounded-xl text-lg font-semibold hover:bg-[#e2c06e] hover:text-gray-900 transition-colors shadow-lg"
          >
            Browse Rooms
          </Link>
        </div>
      </div>

      {/* Room Types */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Our Room Types</h2>
          <Link to="/rooms" className="text-[#1a3557] hover:text-[#c9a84c] font-medium transition-colors">View All →</Link>
        </div>

        {data?.items && data.items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.items.map(room => <RoomCard key={room.id} room={room} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">Loading rooms...</div>
        )}
      </div>

      {/* Feature Highlights */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-12">Why Choose Us</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              { icon: '🛏️', title: 'Comfortable Rooms', desc: 'Well-furnished rooms with modern amenities for a restful stay.' },
              { icon: '🔒', title: 'Secure Booking', desc: 'Razorpay-powered secure payments with instant confirmation.' },
              { icon: '📞', title: '24/7 Support', desc: 'Our team is always available to assist you during your stay.' },
            ].map(f => (
              <div key={f.title} className="text-center p-6">
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-gray-800 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#1a3557] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-blue-200 text-sm">© {new Date().getFullYear()} Kshipra Prasada comforts. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
