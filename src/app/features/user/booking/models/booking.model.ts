export interface BookingSummaryResponse {
  bookingId: number;
  bookingReference: string;
  status: string;
  totalPrice: number;
  currency: string;
  createdAt: string;
}

export interface BookingListItemResponse {
  bookingId: number;
  bookingReference: string;
  createdAt: string;
  status: string;
  paymentStatus: string | null;
  totalPrice: number;
  currency: string;
  itemCount: number;
}

export interface BookingDetailsResponse {
  bookingId: number;
  bookingReference: string;
  createdAt: string;
  status: string;
  paymentStatus: string | null;
  totalPrice: number;
  currency: string;

  items: BookingItemDetailsResponse[];
}

export interface BookingItemDetailsResponse {
  bookingItemId: number;

  eventId: number;
  eventTitle: string;

  eventSessionId: number | null;
  sessionStartDateTime: string | null;
  sessionEndDateTime: string | null;

  requiresTimeSlot: boolean;

  venue: string | null;
  hall: string | null;

  eventTicketPackageId: number | null;
  ticketPackageName: string | null;

  quantity: number;
  unitPrice: number;
  itemTotal: number;

  // Resolved historical names
  eventTitleAr?: string | null;
  eventTitleEn?: string | null;

  ticketPackageNameAr?: string | null;
  ticketPackageNameEn?: string | null;

  // Resolved location translations
  venueAr?: string | null;
  venueEn?: string | null;

  hallAr?: string | null;
  hallEn?: string | null;

  // Localized display values
  displayEventTitle?: string | null;
  displayTicketPackageName?: string | null;
  displayVenue?: string | null;
  displayHall?: string | null;
}