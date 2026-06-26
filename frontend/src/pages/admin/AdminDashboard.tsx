import { useQuery } from '@tanstack/react-query'
import { adminApi } from '../../api/admin'

export default function AdminDashboard() {
  const { data: report, isLoading } = useQuery({
    queryKey: ['admin', 'report', 'today'],
    queryFn: () => adminApi.getDailyReport(),
    refetchInterval: 30000,
  })

  const stats = [
    { label: 'Total Bookings', value: report?.totalBookings ?? 0, icon: '📋', color: 'bg-blue-50 text-[#1a3557]' },
    { label: 'Confirmed', value: report?.confirmedBookings ?? 0, icon: '✅', color: 'bg-green-50 text-green-700' },
    { label: 'Checked In', value: report?.checkedInBookings ?? 0, icon: '🏨', color: 'bg-purple-50 text-purple-700' },
    { label: 'Cancelled', value: report?.cancelledBookings ?? 0, icon: '❌', color: 'bg-red-50 text-red-700' },
    { label: 'Revenue', value: `₹${(report?.totalRevenue ?? 0).toLocaleString()}`, icon: '💰', color: 'bg-yellow-50 text-yellow-700' },
    { label: 'Occupancy', value: `${((report?.occupancyRate ?? 0) * 100).toFixed(0)}%`, icon: '📊', color: 'bg-orange-50 text-orange-700' },
  ]

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 text-sm">Today's overview — {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="bg-white rounded-xl h-28 animate-pulse shadow-sm" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map(s => (
            <div key={s.label} className={`rounded-xl p-4 shadow-sm ${s.color}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{s.icon}</span>
              </div>
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-sm opacity-70">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Quick Links</h2>
        <div className="flex gap-3 flex-wrap">
          <a href="/admin/bookings" className="bg-[#1a3557] text-white px-4 py-2 rounded-lg text-sm hover:bg-[#122540] transition-colors">Manage Bookings</a>
          <a href="/admin/prices" className="bg-[#c9a84c] text-white px-4 py-2 rounded-lg text-sm hover:bg-[#e2c06e] hover:text-gray-900 transition-colors">Update Prices</a>
          <a href="/admin/report" className="border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors">Full Report</a>
        </div>
      </div>
    </div>
  )
}
