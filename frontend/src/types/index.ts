export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string }
}

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  role: 'Guest' | 'Admin'
  createdAt: string
}

export interface RoomType {
  id: string
  name: string
  slug: string
  description?: string
  pricePerNight: number
  maxGuests: number
  imageUrls: string[]
  amenities: string[]
  unitCount: number
  averageRating: number
  reviewCount: number
}

export interface Room {
  id: string
  roomName: string
  roomNumber?: string
  isActive: boolean
  imageUrl?: string
  description?: string
  notes?: string
  roomTypeId: string
  roomTypeName: string
  pricePerNight: number
  maxGuests: number
  amenities: string[]
}

export interface CartItem {
  id: string
  roomTypeId: string
  roomTypeName: string
  roomTypeSlug: string
  pricePerNight: number
  imageUrl?: string
  checkIn: string
  checkOut: string
  guests: number
  nights: number
  subtotal: number
}

export interface Cart {
  id: string
  items: CartItem[]
  subtotal: number
  discountAmount: number
  total: number
  couponCode?: string
}

export interface BookingItem {
  id: string
  roomTypeName: string
  roomName: string
  checkIn: string
  checkOut: string
  guests: number
  nights: number
  pricePerNight: number
  subtotal: number
}

export interface Booking {
  id: string
  bookingNumber: string
  status: BookingStatus
  paymentStatus: string
  guestName: string
  guestEmail: string
  checkIn: string
  checkOut: string
  subtotal: number
  discountAmount: number
  total: number
  taxAmount: number
  items: BookingItem[]
  payment?: PaymentSummary
  createdAt: string
  cancelledAt?: string
  cancellationReason?: string
}

export interface PaymentSummary {
  id: string
  status: string
  amountRupees: number
  paymentMethod?: string
  refund?: {
    status: string
    amountRupees: number
    percentage: number
  }
}

export type BookingStatus = 'Pending' | 'Confirmed' | 'CheckedIn' | 'CheckedOut' | 'Cancelled' | 'NoShow'
export type PaymentStatus = 'Pending' | 'Captured' | 'Failed' | 'Refunded' | 'PartialRefund'

export interface Review {
  id: string
  userId: string
  userName: string
  roomTypeId: string
  bookingId?: string
  rating: number
  comment?: string
  isApproved: boolean
  createdAt: string
}

export interface RoomRatingSummary {
  roomTypeId: string
  averageRating: number
  totalReviews: number
  ratingDistribution: Record<number, number>
}

export interface WishlistItem {
  id: string
  roomTypeId: string
  roomTypeName: string
  roomTypeSlug: string
  pricePerNight: number
  maxGuests: number
  imageUrl?: string
  addedAt: string
}

export interface Coupon {
  id: string
  code: string
  discountType: 'Percentage' | 'Fixed'
  discountValue: number
  minimumOrderAmount?: number
  maxUses?: number
  timesUsed: number
  expiresAt?: string
  isActive: boolean
}

export interface CouponValidation {
  isValid: boolean
  discountAmount: number
  message?: string
}

export interface AdminRoomType {
  id: string
  name: string
  slug: string
  description?: string
  pricePerNight: number
  maxGuests: number
  imageUrls: string[]
  amenities: string[]
  isActive: boolean
  sortOrder: number
  rooms: AdminRoom[]
}

export interface AdminRoom {
  id: string
  roomTypeId: string
  roomName: string
  roomNumber?: string
  isActive: boolean
  imageUrl?: string
  description?: string
  notes?: string
}

export interface UnitStatus {
  roomName: string
  roomTypeName: string
  isActive: boolean
  isOccupied: boolean
  guestName?: string
  bookingNumber?: string
  checkIn?: string
  checkOut?: string
}

export interface DailyReport {
  date: string
  totalBookings: number
  confirmedBookings: number
  checkedInBookings: number
  checkedOutBookings: number
  cancelledBookings: number
  availableUnits: number
  occupiedUnits: number
  blockedUnits: number
  totalRevenue: number
  pendingRevenue: number
  occupancyRate: number
  units: UnitStatus[]
  bookings: AdminBooking[]
}

export interface AdminBooking {
  id: string
  bookingNumber: string
  guestName: string
  guestEmail: string
  status: BookingStatus
  paymentStatus: string
  total: number
  itemCount: number
  checkIn: string
  checkOut: string
  createdAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}
