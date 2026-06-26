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
  cartId: string
  roomTypeId: string
  roomTypeName: string
  roomTypeSlug: string
  pricePerNight: number
  maxGuests: number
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
  couponDiscount?: number
}

export interface BookingItem {
  id: string
  roomId: string
  roomName: string
  roomTypeId: string
  roomTypeName: string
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
  userId: string
  status: BookingStatus
  paymentStatus: PaymentStatus
  items: BookingItem[]
  subtotal: number
  discountAmount: number
  total: number
  couponCode?: string
  specialRequests?: string
  guestName: string
  guestEmail: string
  guestPhone?: string
  checkIn: string
  checkOut: string
  createdAt: string
  updatedAt: string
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
  imageUrls: string[]
  maxGuests: number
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

export interface DailyReport {
  date: string
  totalBookings: number
  confirmedBookings: number
  checkedInBookings: number
  checkedOutBookings: number
  cancelledBookings: number
  totalRevenue: number
  pendingRevenue: number
  occupancyRate: number
}

export interface AdminBooking {
  id: string
  bookingNumber: string
  guestName: string
  guestEmail: string
  status: BookingStatus
  paymentStatus: PaymentStatus
  total: number
  checkIn: string
  checkOut: string
  createdAt: string
  itemCount: number
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}
