import type {
  LocationTranslationResponse,
  LocationTranslationScope,
} from '../models/admin-localization.model';

import { normalizeAdminText } from './admin-localization.helper';

// ========================================
// LOCATION CONTEXT
// ========================================

export interface AdminLocationContext {
  originalText: string | null;

  cityId: number | null;

  parentVenue: string | null;

  eventId: number | null;
}

export interface AdminLocationScopeValues {
  cityId: number | null;

  parentVenue: string | null;

  eventId: number | null;
}

export interface AdminLocationCoverage {
  ar: string | null;

  en: string | null;

  complete: boolean;
}

// ========================================
// TEXT COMPARISON
// ========================================

export function sameAdminLocationText(
  first: string | null | undefined,
  second: string | null | undefined,
): boolean {
  const firstValue = normalizeAdminText(first);

  const secondValue = normalizeAdminText(second);

  return (
    firstValue !== null &&
    secondValue !== null &&
    firstValue.toUpperCase() === secondValue.toUpperCase()
  );
}

// ========================================
// CONTEXT NORMALIZATION
// ========================================

export function normalizeAdminLocationContext(context: AdminLocationContext): AdminLocationContext {
  return {
    originalText: normalizeAdminText(context.originalText),

    cityId: context.cityId,

    parentVenue: normalizeAdminText(context.parentVenue),

    eventId: context.eventId,
  };
}

export function getAdminLocationContextKey(context: AdminLocationContext): string {
  return JSON.stringify(normalizeAdminLocationContext(context));
}

// ========================================
// CONTEXT VALIDATION
// ========================================

export function isValidAdminLocationContext(context: AdminLocationContext): boolean {
  const normalized = normalizeAdminLocationContext(context);

  return (
    normalized.originalText !== null &&
    normalized.originalText.length <= 200 &&
    normalized.cityId !== null &&
    Number.isSafeInteger(normalized.cityId) &&
    normalized.cityId > 0 &&
    (normalized.parentVenue?.length ?? 0) <= 200 &&
    (normalized.eventId === null ||
      (Number.isSafeInteger(normalized.eventId) && normalized.eventId > 0))
  );
}

// ========================================
// AVAILABLE SCOPES
// ========================================

export function getAvailableAdminLocationScopes(
  context: AdminLocationContext,
): LocationTranslationScope[] {
  if (!isValidAdminLocationContext(context)) {
    return [];
  }

  const normalized = normalizeAdminLocationContext(context);

  const scopes: LocationTranslationScope[] = ['global', 'city'];

  if (normalized.parentVenue !== null) {
    scopes.push('parentVenue');
  }

  if (normalized.eventId !== null) {
    scopes.push('event');
  }

  return scopes;
}

export function getDefaultAdminLocationScope(
  context: AdminLocationContext,
): LocationTranslationScope {
  return normalizeAdminText(context.parentVenue) ? 'parentVenue' : 'city';
}

// ========================================
// BUILD EXACT SCOPE
// ========================================

export function buildAdminLocationScope(
  context: AdminLocationContext,
  scope: LocationTranslationScope,
): AdminLocationScopeValues | null {
  const normalized = normalizeAdminLocationContext(context);

  if (!getAvailableAdminLocationScopes(normalized).includes(scope)) {
    return null;
  }

  switch (scope) {
    case 'global':
      return {
        cityId: null,
        parentVenue: null,
        eventId: null,
      };

    case 'city':
      return {
        cityId: normalized.cityId,
        parentVenue: null,
        eventId: null,
      };

    case 'parentVenue':
      return {
        cityId: normalized.cityId,
        parentVenue: normalized.parentVenue,
        eventId: null,
      };

    case 'event':
      return {
        cityId: null,
        parentVenue: null,
        eventId: normalized.eventId,
      };
  }
}

// ========================================
// SCOPE IDENTIFICATION
// ========================================

export function getAdminLocationScope(
  entry: LocationTranslationResponse,
): LocationTranslationScope {
  if (entry.eventId !== null) {
    return 'event';
  }

  if (entry.parentVenue !== null) {
    return 'parentVenue';
  }

  if (entry.cityId !== null) {
    return 'city';
  }

  return 'global';
}

// ========================================
// SCOPE PRIORITY
// ========================================

export function getAdminLocationPriority(
  entry: LocationTranslationResponse,
  context: AdminLocationContext,
): number {
  if (!sameAdminLocationText(entry.originalText, context.originalText)) {
    return 0;
  }

  if (entry.eventId !== null) {
    return entry.eventId === context.eventId ? 4 : 0;
  }

  if (entry.parentVenue !== null) {
    return entry.cityId === context.cityId &&
      sameAdminLocationText(entry.parentVenue, context.parentVenue)
      ? 3
      : 0;
  }

  if (entry.cityId !== null) {
    return entry.cityId === context.cityId ? 2 : 0;
  }

  return 1;
}

// ========================================
// MATCHING TRANSLATIONS
// ========================================

export function getMatchingAdminLocationTranslations(
  entries: readonly LocationTranslationResponse[],
  context: AdminLocationContext,
): LocationTranslationResponse[] {
  return entries
    .filter((entry) => getAdminLocationPriority(entry, context) > 0)
    .sort(
      (first, second) =>
        getAdminLocationPriority(second, context) - getAdminLocationPriority(first, context) ||
        first.id - second.id,
    );
}

export function findAdminLocationInScope(
  entries: readonly LocationTranslationResponse[],
  context: AdminLocationContext,
  scope: LocationTranslationScope,
): LocationTranslationResponse | null {
  return (
    getMatchingAdminLocationTranslations(entries, context).find(
      (entry) => getAdminLocationScope(entry) === scope,
    ) ?? null
  );
}

// ========================================
// BILINGUAL COVERAGE
// ========================================

export function getAdminLocationCoverage(
  entries: readonly LocationTranslationResponse[],
  context: AdminLocationContext,
): AdminLocationCoverage {
  if (!normalizeAdminText(context.originalText)) {
    return {
      ar: null,

      en: null,

      complete: true,
    };
  }

  const matches = getMatchingAdminLocationTranslations(entries, context);

  let ar: string | null = null;

  let en: string | null = null;

  for (const entry of matches) {
    ar ??= normalizeAdminText(entry.nameAr);

    en ??= normalizeAdminText(entry.nameEn);

    if (ar !== null && en !== null) {
      break;
    }
  }

  return {
    ar,

    en,

    complete: ar !== null && en !== null,
  };
}
