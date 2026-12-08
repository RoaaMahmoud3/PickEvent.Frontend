import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// BOOKING MODEL
// ========================================

export type BookingModel =
  'BowlingGame' | 'Card' | 'EventTicket' | 'Reservation' | 'Session' | 'TimeSlot' | 'Ticket';

// ========================================
// PRICING TYPE
// ========================================

export type PricingType =
  | 'ActivityPackages'
  | 'CreditPackage'
  | 'EntryPlusPerRide'
  | 'EntryPlusRidesBalance'
  | 'FreeEntry'
  | 'GeneralEntryTicket'
  | 'PerActivityTicket'
  | 'PerPerson'
  | 'PerPersonPerGame'
  | 'PerSession'
  | 'SessionTicket'
  | 'TieredDayTicket'
  | 'VisitorCategoryTicket';

// ========================================
// BOOKING CONFIGURATION RESPONSE
// ========================================

export interface AdminBookingConfigurationResponse {
  id: number;

  eventId: number;

  bookingModel: BookingModel | null;

  pricingType: PricingType | null;

  durationMinutes: number | null;

  slotIntervalMinutes: number | null;

  minPeople: number | null;

  maxPeople: number | null;

  peopleIncluded: number | null;

  requiresTimeSlot: boolean;

  openingHoursJson: string | null;

  detailsJson: string | null;

  // Stored translations
  detailsTranslationsJson?: string | null;

  // Localized display content
  displayDetailsJson?: string | null;
}

// ========================================
// BOOKING CONFIGURATION REQUEST
// ========================================

export interface AdminBookingConfigurationRequest {
  bookingModel: BookingModel | null;

  pricingType: PricingType | null;

  durationMinutes: number | null;

  slotIntervalMinutes: number | null;

  minPeople: number | null;

  maxPeople: number | null;

  peopleIncluded: number | null;

  requiresTimeSlot: boolean;

  openingHoursJson: string | null;

  detailsJson: string | null;

  translations?: ContentTranslations;

  expectedVersion?: string;
}
