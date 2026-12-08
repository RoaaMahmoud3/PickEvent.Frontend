import type { ContentTranslations } from '../../localization/models/admin-localization.model';

// ========================================
// EVENT CONSTANTS
// ========================================

export const ADMIN_EVENT_CURRENCY = 'EGP';

// ========================================
// LOOKUP RESPONSE
// ========================================

export interface AdminIdNameResponse {
  id: number;

  name: string;

  nameAr?: string | null;

  nameEn?: string | null;

  displayName?: string | null;
}

// ========================================
// EVENT STATUS
// ========================================

export type AdminEventStatus = 'Active' | 'Archived';

// ========================================
// EVENT RESPONSE
// ========================================

export interface AdminEventResponse {
  id: number;

  organizer: AdminIdNameResponse | null;

  title: string;

  description: string | null;

  category: AdminIdNameResponse;

  city: AdminIdNameResponse;

  area: AdminIdNameResponse | null;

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

  moods: number;

  status: AdminEventStatus;

  createdAt: string;

  detailsJson: string | null;

  isFavorite: boolean;

  averageRating: number | null;

  reviewCount: number;

  // ========================================
  // STORED TRANSLATIONS
  // ========================================

  titleAr?: string | null;

  titleEn?: string | null;

  descriptionAr?: string | null;

  descriptionEn?: string | null;

  addressAr?: string | null;

  addressEn?: string | null;

  detailsTranslationsJson?: string | null;

  // ========================================
  // RESOLVED LOCATION TRANSLATIONS
  // ========================================

  venueAr?: string | null;

  venueEn?: string | null;

  hallAr?: string | null;

  hallEn?: string | null;

  // ========================================
  // LOCALIZED DISPLAY VALUES
  // ========================================

  displayTitle?: string | null;

  displayDescription?: string | null;

  displayAddress?: string | null;

  displayVenue?: string | null;

  displayHall?: string | null;

  displayDetailsJson?: string | null;
}

// ========================================
// SHARED EVENT WRITE REQUEST
// ========================================

export interface AdminEventUpsertRequest {
  organizerId: number | null;

  title: string;

  description: string | null;

  categoryId: number;

  cityId: number;

  areaId: number | null;

  venue: string | null;

  hall: string | null;

  address: string | null;

  price: number;

  currency: typeof ADMIN_EVENT_CURRENCY;

  capacity: number;

  isBigEvent: boolean;

  minimumAge: number | null;

  imageUrl: string | null;

  detailsJson: string | null;

  translations?: ContentTranslations;
}

// ========================================
// CREATE EVENT REQUEST
// ========================================

export interface AdminCreateEventRequest extends AdminEventUpsertRequest {
  moods: number;

  translations: ContentTranslations;
}

// ========================================
// UPDATE EVENT REQUEST
// ========================================

export interface AdminUpdateEventRequest extends AdminEventUpsertRequest {
  moods?: number | null;

  expectedVersion: string;
}
