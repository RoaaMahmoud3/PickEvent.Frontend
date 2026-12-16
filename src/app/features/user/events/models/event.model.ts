export interface EventLookup {
  id: number;
  name: string;

  // Stored translations
  nameAr?: string | null;
  nameEn?: string | null;

  // Localized display value
  displayName?: string | null;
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

  // Stored translations
  titleAr?: string | null;
  titleEn?: string | null;

  descriptionAr?: string | null;
  descriptionEn?: string | null;

  addressAr?: string | null;
  addressEn?: string | null;

  detailsTranslationsJson?: string | null;

  // Resolved location translations
  venueAr?: string | null;
  venueEn?: string | null;

  hallAr?: string | null;
  hallEn?: string | null;

  // Localized display values
  displayTitle?: string | null;
  displayDescription?: string | null;
  displayAddress?: string | null;
  displayVenue?: string | null;
  displayHall?: string | null;

  displayDetailsJson?: string | null;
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

  // Stored translations
  detailsTranslationsJson?: string | null;

  // Resolved location translations
  venueAr?: string | null;
  venueEn?: string | null;

  hallAr?: string | null;
  hallEn?: string | null;

  // Localized display values
  displayVenue?: string | null;
  displayHall?: string | null;
  displayDetailsJson?: string | null;
}

// Canonical server-derived compatibility; weekday numbers follow Sunday = 0.
export interface PackageAvailability {
  isValid: boolean;
  allowedWeekdays?: number[] | null;
  confirmationCategory?: string | null;
  requiresDatedSession: boolean;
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
  availability?: PackageAvailability;

  // Stored translations
  nameAr?: string | null;
  nameEn?: string | null;

  descriptionAr?: string | null;
  descriptionEn?: string | null;

  detailsTranslationsJson?: string | null;

  // Localized display values
  displayName?: string | null;
  displayDescription?: string | null;
  displayDetailsJson?: string | null;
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
  requiresPackage?: boolean;

  openingHoursJson: string | null;
  detailsJson: string | null;

  // Stored translations
  detailsTranslationsJson?: string | null;

  // Localized display value
  displayDetailsJson?: string | null;
}