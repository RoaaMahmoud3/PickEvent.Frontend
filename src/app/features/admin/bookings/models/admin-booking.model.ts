export interface AdminBookingListItem {
  bookingId: number;
  bookingReference: string;
  createdAt: string;
  status: string;
  paymentStatus: string | null;
  totalPrice: number;
  currency: string;
  itemCount: number;
  userId: number;
  userFullName: string;
  userEmail: string;
}

export interface AdminBookingItemDetails {
  bookingItemId: number;
  eventId: number;
  eventTitle: string;
  eventSessionId: number | null;
  sessionStartDateTime: string | null;
  eventTicketPackageId: number | null;
  ticketPackageName: string | null;
  quantity: number;
  unitPrice: number;
  itemTotal: number;
}

export interface AdminBookingDetails {
  bookingId: number;
  bookingReference: string;
  createdAt: string;
  status: string;
  paymentStatus: string | null;
  totalPrice: number;
  currency: string;
  userId: number;
  userFullName: string;
  userEmail: string;
  items: AdminBookingItemDetails[];
}

export interface AdminBookingQueryParams {
  pageNumber?: number;
  pageSize?: number;
  status?: string;
}