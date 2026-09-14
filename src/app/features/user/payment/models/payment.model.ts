export interface PaymentCheckoutResponse {
  paymentId: number;
  bookingId: number;
  status: string;
  amount: number;
  currency: string;
  bookingExpiresAt: string | null;
  checkoutUrl: string;
}

export interface PaymentStatusResponse {
  bookingId: number;
  bookingReference: string;
  bookingStatus: string;
  paymentId: number | null;
  paymentStatus: string | null;
  amount: number;
  currency: string;
  createdAt: string | null;
  paidAt: string | null;
  bookingExpiresAt: string | null;
}