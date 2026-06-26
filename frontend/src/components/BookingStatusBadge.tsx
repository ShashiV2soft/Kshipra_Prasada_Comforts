import type { BookingStatus } from '../types'

const STATUS_CONFIG: Record<BookingStatus, { label: string; className: string }> = {
  Pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800' },
  Confirmed: { label: 'Confirmed', className: 'bg-green-100 text-green-800' },
  CheckedIn: { label: 'Checked In', className: 'bg-blue-100 text-blue-800' },
  CheckedOut: { label: 'Checked Out', className: 'bg-gray-100 text-gray-800' },
  Cancelled: { label: 'Cancelled', className: 'bg-red-100 text-red-800' },
  NoShow: { label: 'No Show', className: 'bg-orange-100 text-orange-800' },
}

export default function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { label, className } = STATUS_CONFIG[status] ?? { label: status, className: 'bg-gray-100 text-gray-800' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {label}
    </span>
  )
}
