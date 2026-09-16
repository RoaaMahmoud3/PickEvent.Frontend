export type BookingModel =
  | 'BowlingGame'
  | 'Card'
  | 'EventTicket'
  | 'Reservation'
  | 'Session'
  | 'TimeSlot'
  | 'Ticket';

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
}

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
}