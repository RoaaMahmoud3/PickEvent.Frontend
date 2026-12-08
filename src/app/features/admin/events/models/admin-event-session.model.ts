import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// SESSION WRITE REQUEST
// ========================================

export interface AdminEventSessionRequest {
  startDateTime: string;

  endDateTime: string | null;

  venue: string | null;

  hall: string | null;

  capacity: number;

  price: number;

  isBookableSeparately: boolean;

  detailsJson: string | null;

  translations?: ContentTranslations;

  expectedVersion?: string;
}

// ========================================
// SESSION RESPONSE
// ========================================

export interface AdminEventSessionResponse extends AdminEventSessionRequest {
  id: number;

  eventId: number;

  eventRecurrenceId: number | null;

  availableTickets: number;

  status: string;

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
