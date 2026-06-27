import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '../../api/admin'
import type { UnitStatus, AdminBooking } from '../../types'

type UnitState = 'Available' | 'Occupied' | 'Blocked'

function unitState(u: UnitStatus): UnitState {
  if (!u.isActive) return 'Blocked'
  if (u.isOccupied) return 'Occupied'
  return 'Available'
}

const STATE_BADGE: Record<UnitState, string> = {
  Available: 'bg-green-100 text-green-800',
  Occupied: 'bg-amber-100 text-amber-800',
  Blocked: 'bg-red-100 text-red-700',
}

const BOOKING_STATUS_BADGE: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  CheckedIn: 'bg-green-100 text-green-700',
  CheckedOut: 'bg-gray-100 text-gray-600',
  Cancelled: 'bg-red-100 text-red-600',
  NoShow: 'bg-orange-100 text-orange-700',
}

function Badge({ label, cls }: { label: string; cls: string }) {
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{label}</span>
}

function MetricCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 flex flex-col gap-0.5">
      <div className={`text-2xl font-bold ${accent ?? 'text-[#1a3557]'}`}>{value}</div>
      <div className="text-sm font-medium text-gray-700">{label}</div>
      {sub && <div className="text-xs text-gray-400">{sub}</div>}
    </div>
  )
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">{title}</h2>
}

export default function AdminReport() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'report', date],
    queryFn: () => adminApi.getDailyReport(date),
  })

  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Daily Operations Report</h1>
          <p className="text-sm text-gray-500 mt-0.5">{formattedDate}</p>
        </div>
        <div className="flex gap-3 items-center">
          <input
            type="date" value={date} onChange={e => setDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]"
          />
          <button
            onClick={() => refetch()}
            className="bg-[#1a3557] text-white px-4 py-2 rounded-lg text-sm hover:bg-[#122540] transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl h-24 animate-pulse shadow-sm" />
          ))}
        </div>
      ) : report ? (
        <>
          {/* Booking activity */}
          <section>
            <SectionHeading title="Booking Activity" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <MetricCard label="New Bookings" value={report.totalBookings} sub="created today" />
              <MetricCard label="Confirmed" value={report.confirmedBookings} />
              <MetricCard label="Arrivals" value={report.checkedInBookings} sub="checked in today" accent="text-green-700" />
              <MetricCard label="Departures" value={report.checkedOutBookings} sub="checked out today" />
              <MetricCard label="Cancelled" value={report.cancelledBookings} accent="text-red-600" />
            </div>
          </section>

          {/* Revenue + Unit inventory */}
          <div className="grid lg:grid-cols-2 gap-6">
            <section>
              <SectionHeading title="Revenue" />
              <div className="grid grid-cols-2 gap-4">
                <MetricCard label="Collected Revenue" value={`₹${report.totalRevenue.toLocaleString()}`} sub="payments captured" accent="text-green-700" />
                <MetricCard label="Pending Revenue" value={`₹${report.pendingRevenue.toLocaleString()}`} sub="awaiting confirmation" />
              </div>
            </section>
            <section>
              <SectionHeading title="Room Inventory" />
              <div className="grid grid-cols-3 gap-4">
                <MetricCard label="Available" value={report.availableUnits} accent="text-green-700" />
                <MetricCard label="Occupied" value={report.occupiedUnits} accent="text-amber-600" />
                <MetricCard label="Blocked" value={report.blockedUnits} accent="text-red-600" />
              </div>
            </section>
          </div>

          {/* Occupancy gauge */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold text-gray-800">Occupancy Rate</h2>
              <span className="text-2xl font-bold text-[#1a3557]">{(report.occupancyRate * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-[#1a3557] h-3 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, report.occupancyRate * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>0%</span>
              <span className="text-gray-500">
                {report.occupiedUnits} of {report.occupiedUnits + report.availableUnits} active rooms occupied
                {report.blockedUnits > 0 && ` · ${report.blockedUnits} blocked`}
              </span>
              <span>100%</span>
            </div>
          </div>

          {/* Room status table */}
          {report.units?.length > 0 && (
            <section className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="font-semibold text-gray-800">Room Status</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{report.units.length} total rooms</p>
                </div>
                <div className="flex gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400 inline-block" />Available
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />Occupied
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-300 inline-block" />Blocked
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 text-left">Room</th>
                      <th className="px-6 py-3 text-left">Type</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-left">Guest</th>
                      <th className="px-6 py-3 text-left">Check-In</th>
                      <th className="px-6 py-3 text-left">Check-Out</th>
                      <th className="px-6 py-3 text-left">Booking #</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {report.units.map(u => {
                      const state = unitState(u)
                      const rowCls = state === 'Blocked'
                        ? 'bg-red-50/40'
                        : state === 'Occupied'
                          ? 'bg-amber-50/30'
                          : ''
                      return (
                        <tr key={u.roomName} className={rowCls}>
                          <td className="px-6 py-3 font-medium text-gray-900">{u.roomName}</td>
                          <td className="px-6 py-3 text-gray-500">{u.roomTypeName}</td>
                          <td className="px-6 py-3">
                            <Badge label={state} cls={STATE_BADGE[state]} />
                          </td>
                          <td className="px-6 py-3 text-gray-700">{u.guestName ?? '—'}</td>
                          <td className="px-6 py-3 text-gray-600">{u.checkIn ?? '—'}</td>
                          <td className="px-6 py-3 text-gray-600">{u.checkOut ?? '—'}</td>
                          <td className="px-6 py-3 font-mono text-xs text-gray-500">{u.bookingNumber ?? '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Bookings created on this date */}
          {report.bookings?.length > 0 ? (
            <section className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-800">Bookings Placed Today</h2>
                <p className="text-xs text-gray-400 mt-0.5">{report.bookings.length} booking{report.bookings.length !== 1 ? 's' : ''} created on this date</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 text-left">Booking #</th>
                      <th className="px-6 py-3 text-left">Guest</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-left">Check-In</th>
                      <th className="px-6 py-3 text-left">Check-Out</th>
                      <th className="px-6 py-3 text-left">Rooms</th>
                      <th className="px-6 py-3 text-right">Amount</th>
                      <th className="px-6 py-3 text-left">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {report.bookings.map((b: AdminBooking) => (
                      <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 font-mono text-xs font-semibold text-[#1a3557]">{b.bookingNumber}</td>
                        <td className="px-6 py-3">
                          <div className="font-medium text-gray-900">{b.guestName}</div>
                          <div className="text-xs text-gray-400">{b.guestEmail}</div>
                        </td>
                        <td className="px-6 py-3">
                          <Badge
                            label={b.status}
                            cls={BOOKING_STATUS_BADGE[b.status] ?? 'bg-gray-100 text-gray-600'}
                          />
                        </td>
                        <td className="px-6 py-3 text-gray-600">{b.checkIn}</td>
                        <td className="px-6 py-3 text-gray-600">{b.checkOut}</td>
                        <td className="px-6 py-3 text-gray-500">{b.itemCount}</td>
                        <td className="px-6 py-3 text-right font-semibold text-gray-900">₹{b.total.toLocaleString()}</td>
                        <td className="px-6 py-3 text-gray-500">{b.paymentStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 border-t border-gray-100">
                    <tr>
                      <td colSpan={6} className="px-6 py-3 text-xs text-gray-500 font-medium">Total</td>
                      <td className="px-6 py-3 text-right font-bold text-[#1a3557]">
                        ₹{report.bookings.reduce((s: number, b: AdminBooking) => s + b.total, 0).toLocaleString()}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
              No new bookings were placed on this date.
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 text-gray-400">No report data for this date.</div>
      )}
    </div>
  )
}
