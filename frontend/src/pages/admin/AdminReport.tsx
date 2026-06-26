import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '../../api/admin'

export default function AdminReport() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'report', date],
    queryFn: () => adminApi.getDailyReport(date),
  })

  const metrics = report ? [
    { label: 'Total Bookings', value: report.totalBookings },
    { label: 'Confirmed', value: report.confirmedBookings },
    { label: 'Checked In', value: report.checkedInBookings },
    { label: 'Checked Out', value: report.checkedOutBookings },
    { label: 'Cancelled', value: report.cancelledBookings },
    { label: 'Total Revenue', value: `₹${report.totalRevenue.toLocaleString()}` },
    { label: 'Pending Revenue', value: `₹${report.pendingRevenue.toLocaleString()}` },
    { label: 'Occupancy Rate', value: `${(report.occupancyRate * 100).toFixed(1)}%` },
  ] : []

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-800">Daily Report</h1>
        <div className="flex gap-3 items-center">
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
          <button onClick={() => refetch()} className="bg-[#1a3557] text-white px-4 py-2 rounded-lg text-sm hover:bg-[#122540] transition-colors">Refresh</button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="bg-white rounded-xl h-24 animate-pulse shadow-sm" />)}
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {metrics.map(m => (
              <div key={m.label} className="bg-white rounded-xl shadow-sm p-4">
                <div className="text-2xl font-bold text-[#1a3557] mb-1">{m.value}</div>
                <div className="text-sm text-gray-500">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Occupancy Gauge</h2>
            <div className="w-full bg-gray-100 rounded-full h-4">
              <div
                className="bg-[#1a3557] h-4 rounded-full transition-all"
                style={{ width: `${Math.min(100, report.occupancyRate * 100).toFixed(1)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>0%</span>
              <span className="font-medium text-[#1a3557]">{(report.occupancyRate * 100).toFixed(1)}% occupied</span>
              <span>100%</span>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-16 text-gray-400">No report data for this date.</div>
      )}
    </div>
  )
}
