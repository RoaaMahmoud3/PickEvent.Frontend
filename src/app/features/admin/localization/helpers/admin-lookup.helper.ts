import type { Language } from '../../../../core/services/language.service';

import type { CreateAdminAreaRequest } from '../../areas/models/admin-area.model';

import type { CreateAdminOrganizerRequest } from '../../organizers/models/admin-organizer.model';

import type { BilingualText } from '../models/admin-localization.model';

import { resolveLocalizedText } from '../../../../shared/helpers/localized-text.helper';

import {
  normalizeAdminText,
  createBilingualText,
  isValidRequiredBilingualText,
  hasBilingualTextChanged,
} from './admin-localization.helper';

// ========================================
// LOOKUP MODELS
// ========================================

export interface AdminLocalizedLookup {
  id: number;

  name: string;

  nameAr?: string | null;

  nameEn?: string | null;
}

export interface AdminLookupDraft {
  name: string;

  nameAr: string;

  nameEn: string;
}

// ========================================
// SUPPORTED CITIES
// ========================================

// Preserve the existing city IDs used by
// the Create and Edit Event forms.

export const ADMIN_CITIES: readonly AdminLocalizedLookup[] = [
  {
    id: 2,
    name: 'Cairo',
    nameAr: 'القاهرة',
    nameEn: 'Cairo',
  },
  {
    id: 1,
    name: 'Giza',
    nameAr: 'الجيزة',
    nameEn: 'Giza',
  },
];

// ========================================
// LOCALIZED DISPLAY
// ========================================

export function resolveAdminLookupName(lookup: AdminLocalizedLookup, language: Language): string {
  return resolveLocalizedText(language, lookup.name, lookup.nameAr, lookup.nameEn);
}

export function sortAdminLookups<T extends AdminLocalizedLookup>(
  items: readonly T[],
  language: Language,
): T[] {
  const locale = language === 'ar' ? 'ar-EG' : 'en-EG';

  return [...items].sort((first, second) => {
    const result = resolveAdminLookupName(first, language).localeCompare(
      resolveAdminLookupName(second, language),
      locale,
    );

    return result || first.id - second.id;
  });
}

// ========================================
// CREATE EMPTY DRAFT
// ========================================

export function createAdminLookupDraft(): AdminLookupDraft {
  return {
    name: '',
    nameAr: '',
    nameEn: '',
  };
}

// ========================================
// NAME VALIDATION
// ========================================

export function isValidAdminLookupDraft(draft: AdminLookupDraft, maximumLength: number): boolean {
  const name = normalizeAdminText(draft.name);

  const translations = createBilingualText(draft.nameAr, draft.nameEn);

  return (
    name !== null &&
    name.length <= maximumLength &&
    isValidRequiredBilingualText(translations, maximumLength)
  );
}

// ========================================
// CREATE AREA PAYLOAD
// ========================================

export function buildCreateAreaRequest(
  cityId: number,
  draft: AdminLookupDraft,
): CreateAdminAreaRequest | null {
  if (!Number.isSafeInteger(cityId) || cityId <= 0 || !isValidAdminLookupDraft(draft, 100)) {
    return null;
  }

  return {
    cityId,

    name: draft.name.trim(),

    translations: {
      name: createBilingualText(draft.nameAr, draft.nameEn),
    },
  };
}

// ========================================
// CREATE ORGANIZER PAYLOAD
// ========================================

export function buildCreateOrganizerRequest(
  draft: AdminLookupDraft,
): CreateAdminOrganizerRequest | null {
  if (!isValidAdminLookupDraft(draft, 200)) {
    return null;
  }

  return {
    name: draft.name.trim(),

    translations: {
      name: createBilingualText(draft.nameAr, draft.nameEn),
    },
  };
}

// ========================================
// EXISTING RECORD TRANSLATIONS
// ========================================

// The create endpoints may return an existing record.
// They do not automatically update its translations.

export function hasMatchingLookupTranslations(
  lookup: AdminLocalizedLookup,
  requestedTranslations: BilingualText,
): boolean {
  const existingTranslations = createBilingualText(lookup.nameAr, lookup.nameEn);

  return !hasBilingualTextChanged(existingTranslations, requestedTranslations);
}
