// ========================================
// SUPPORTED TRANSLATION RESOURCES
// ========================================

export type AdminTranslationResource =
  | 'events'
  | 'categories'
  | 'cities'
  | 'areas'
  | 'organizers'
  | 'packages'
  | 'sessions'
  | 'booking-configurations';

export type AdminDetailsResource = 'events' | 'packages' | 'sessions' | 'booking-configurations';

export type BilingualContentField = 'name' | 'title' | 'description' | 'address';

// ========================================
// BILINGUAL CONTENT
// ========================================

export interface BilingualText {
  ar: string | null;
  en: string | null;
}

export interface DetailsTranslation {
  json: string | null;
}

export interface ContentTranslations {
  name?: BilingualText;
  title?: BilingualText;
  description?: BilingualText;
  address?: BilingualText;
  details?: DetailsTranslation;
}

// ========================================
// TRANSLATION SNAPSHOT
// ========================================

export interface AdminTranslationSnapshot {
  resource: AdminTranslationResource;

  id: number;

  original: Record<string, string | null>;

  translations: Record<string, string | null>;

  version: string;
}

// ========================================
// TRANSLATION UPDATE
// ========================================

export interface PatchAdminTranslationsRequest {
  expectedVersion: string;

  fields: Record<string, string | null>;
}

// ========================================
// LOCATION TRANSLATIONS
// ========================================

export type LocationTranslationScope = 'global' | 'city' | 'parentVenue' | 'event';

export interface LocationTranslationResponse {
  id: number;

  originalText: string;

  cityId: number | null;

  parentVenue: string | null;

  eventId: number | null;

  nameAr: string | null;

  nameEn: string | null;

  version: string;
}

export interface CreateLocationTranslationRequest {
  originalText: string;

  cityId: number | null;

  parentVenue: string | null;

  eventId: number | null;

  nameAr: string;

  nameEn: string;
}

export interface LocationTranslationQueryParams {
  pageNumber?: number;

  pageSize?: number;

  search?: string;

  cityId?: number;

  eventId?: number;
}

export interface PatchLocationTranslationRequest {
  expectedVersion: string;

  fields: Partial<{
    nameAr: string | null;
    nameEn: string | null;
  }>;
}

// ========================================
// DETAILS TRANSLATION EDITOR
// ========================================

export interface DetailsTranslationField {
  path: string;

  original: string;

  ar: string;

  en: string;
}
