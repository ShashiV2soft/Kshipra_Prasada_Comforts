import { apiClient } from './client'

export interface PaymentOrder { orderId: string; amount: number; currency: string; keyId: string; bookingId: string }

export const paymentsApi = {
  createOrder: (bookingId: string) =>
    apiClient.post<{ data: PaymentOrder }>('/payments/create-order', { bookingId }).then(r => r.data.data),

  verify: (data: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string; bookingId: string }) =>
    apiClient.post<{ data: { verified: boolean } }>('/payments/verify', data).then(r => r.data.data),

  retry: (paymentId: string) =>
    apiClient.post<{ data: PaymentOrder }>(`/payments/${paymentId}/retry`).then(r => r.data.data),
}
