export interface EventLookup {
  id: number;
  name: string;
}

export interface EventResponse {
  id: number;
  title: string;
  organizer: EventLookup | null;
  description: string | null;
  category: EventLookup;
  city: EventLookup;
  area: EventLookup | null;

  venue: string | null;
  hall: string | null;
  address: string | null;

  price: number;
  currency: string;

  capacity: number;
  availableTickets: number;

  isBigEvent: boolean;
  minimumAge: number | null;

  imageUrl: string | null;
  status: string;
  createdAt: string;

  detailsJson: string | null;

  isFavorite: boolean;
  averageRating: number | null;
  reviewCount: number;
}

export interface EventSessionResponse {
  id: number;
  eventId: number;
  eventRecurrenceId: number | null;

  startDateTime: string;
  endDateTime: string | null;

  venue: string | null;
  hall: string | null;

  capacity: number;
  availableTickets: number;

  price: number;
  isBookableSeparately: boolean;

  status: string;
  detailsJson: string | null;
}

export interface EventTicketPackageResponse {
  id: number;
  eventId: number;

  name: string;
  description: string | null;

  price: number;

  capacity: number;
  availableTickets: number;

  status: string;

  detailsJson: string | null;
  imageUrl: string | null;

  linkedSessionIds: number[];
}

export interface EventBookingConfigurationResponse {
  id: number;
  eventId: number;

  bookingModel: string | null;
  pricingType: string | null;

  durationMinutes: number | null;
  slotIntervalMinutes: number | null;

  minPeople: number | null;
  maxPeople: number | null;
  peopleIncluded: number | null;

  requiresTimeSlot: boolean;

  openingHoursJson: string | null;
  detailsJson: string | null;
}
