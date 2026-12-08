import type {
  AdminTranslationSnapshot,
  BilingualText,
  ContentTranslations,
  DetailsTranslationField,
} from '../../localization/models/admin-localization.model';

import type { AdminEventResponse } from '../models/admin-event.model';

import {
  normalizeAdminText,
  createBilingualText,
  isValidRequiredBilingualText,
  isValidOptionalBilingualText,
  hasAdminSourceChanged,
  hasBilingualTextChanged,
  getSnapshotOriginalText,
  getSnapshotBilingualText,
  readDetailsTranslationFields,
  buildDetailsTranslationsJson,
  haveDetailsDisplayTextsChanged,
} from '../../localization/helpers/admin-localization.helper';

// ========================================
// EVENT CONTENT FIELDS
// ========================================

export type AdminEventContentField = 'title' | 'description' | 'address';

export const ADMIN_EVENT_CONTENT_LIMITS = {
  title: 200,
  description: 2000,
  address: 500,
} as const;

const CONTENT_FIELDS: readonly AdminEventContentField[] = ['title', 'description', 'address'];

// ========================================
// ORIGINAL EVENT CONTENT
// ========================================

export interface AdminEventOriginalContent {
  title: string | null;
  description: string | null;
  address: string | null;
  venue: string | null;
  hall: string | null;
  detailsJson: string | null;
}

export interface NormalizedAdminEventContent {
  title: string;
  description: string | null;
  address: string | null;
  venue: string | null;
  hall: string | null;
  detailsJson: string | null;
}

// ========================================
// TRANSLATION DRAFT
// ========================================

export interface AdminEventTextDraft {
  ar: string;
  en: string;
}

export type AdminEventTranslationDraft = Record<AdminEventContentField, AdminEventTextDraft>;

// ========================================
// VALIDATION RESULT
// ========================================

export type AdminEventContentResult =
  | {
      valid: true;

      original: NormalizedAdminEventContent;

      translations: ContentTranslations;
    }
  | {
      valid: false;

      reason:
        | 'titleRequired'
        | 'maximumLengthExceeded'
        | 'requiredTranslations'
        | 'clearOptionalTranslations'
        | 'invalidDetailsJson'
        | 'incompleteDetailsTranslation'
        | 'invalidDetailsTranslation';

      field?: AdminEventContentField;

      maximumLength?: number;
    };

// ========================================
// CREATE TRANSLATION DRAFT
// ========================================

export function createAdminEventTranslationDraft(
  snapshot: AdminTranslationSnapshot | null = null,
): AdminEventTranslationDraft {
  const readField = (field: AdminEventContentField): AdminEventTextDraft => {
    const pair = snapshot ? getSnapshotBilingualText(snapshot, field) : null;

    return {
      ar: pair?.ar ?? '',
      en: pair?.en ?? '',
    };
  };

  return {
    title: readField('title'),

    description: readField('description'),

    address: readField('address'),
  };
}

// ========================================
// PRESERVE UNCHANGED ORIGINAL VALUES
// ========================================

export function preserveAdminEventOriginal(
  value: string | null | undefined,
  previous: string | null | undefined,
  isEdit: boolean,
): string | null {
  // Preserve the exact stored value when the admin
  // has not changed the corresponding form field.

  if (isEdit && (value ?? '') === (previous ?? '')) {
    return previous ?? null;
  }

  return normalizeAdminText(value);
}

// ========================================
// NORMALIZE EVENT CONTENT
// ========================================

export function normalizeAdminEventContent(
  value: AdminEventOriginalContent,
  snapshot: AdminTranslationSnapshot | null = null,
): NormalizedAdminEventContent {
  const preserve = (field: keyof AdminEventOriginalContent): string | null =>
    preserveAdminEventOriginal(
      value[field],

      snapshot ? getSnapshotOriginalText(snapshot, field) : null,

      snapshot !== null,
    );

  return {
    // The backend always trims the title.
    title: normalizeAdminText(value.title) ?? '',

    description: preserve('description'),

    address: preserve('address'),

    venue: preserve('venue'),

    hall: preserve('hall'),

    detailsJson: preserve('detailsJson'),
  };
}

// ========================================
// VALIDATE EVENT TRANSLATION SNAPSHOT
// ========================================

export function isMatchingAdminEventSnapshot(
  event: AdminEventResponse,
  snapshot: AdminTranslationSnapshot,
): boolean {
  if (snapshot.resource !== 'events' || snapshot.id !== event.id || !snapshot.version?.trim()) {
    return false;
  }

  const originals: AdminEventOriginalContent = {
    title: event.title,

    description: event.description,

    address: event.address,

    venue: event.venue,

    hall: event.hall,

    detailsJson: event.detailsJson,
  };

  const originalFields = Object.keys(originals) as (keyof AdminEventOriginalContent)[];

  const originalsMatch = originalFields.every(
    (field) =>
      Object.prototype.hasOwnProperty.call(snapshot.original, field) &&
      getSnapshotOriginalText(snapshot, field) === originals[field],
  );

  if (!originalsMatch) {
    return false;
  }

  const translations: Record<string, string | null> = {
    titleAr: event.titleAr ?? null,

    titleEn: event.titleEn ?? null,

    descriptionAr: event.descriptionAr ?? null,

    descriptionEn: event.descriptionEn ?? null,

    addressAr: event.addressAr ?? null,

    addressEn: event.addressEn ?? null,

    detailsTranslationsJson: event.detailsTranslationsJson ?? null,
  };

  return Object.entries(translations).every(
    ([field, value]) =>
      Object.prototype.hasOwnProperty.call(snapshot.translations, field) &&
      snapshot.translations[field] === value,
  );
}

// ========================================
// READ EXISTING DETAILS TRANSLATIONS
// ========================================

export function readAdminEventDetailsTranslations(
  originalJson: string | null | undefined,
  snapshot: AdminTranslationSnapshot | null = null,
): DetailsTranslationField[] | null {
  return readDetailsTranslationFields(
    'events',

    originalJson,

    snapshot?.translations['detailsTranslationsJson'],
  );
}

// ========================================
// SYNCHRONIZE DETAILS TRANSLATION FIELDS
// ========================================

export function synchronizeAdminEventDetailsFields(
  originalJson: string | null | undefined,

  previousFields: readonly DetailsTranslationField[],
): DetailsTranslationField[] | null {
  const currentFields = readDetailsTranslationFields('events', originalJson);

  if (currentFields === null) {
    return null;
  }

  const previousByPath = new Map(previousFields.map((field) => [field.path, field]));

  return currentFields.map((field) => {
    const previous = previousByPath.get(field.path);

    // Preserve translations only when the source
    // text still belongs to the same field.

    if (previous && previous.original === field.original) {
      return {
        ...field,

        ar: previous.ar,

        en: previous.en,
      };
    }

    // Changed source text requires new translations.
    // Never silently reuse outdated translated text.

    return {
      ...field,

      ar: '',

      en: '',
    };
  });
}

// ========================================
// DETAILS TRANSLATION CHANGE DETECTION
// ========================================

function haveDetailsTranslationsChanged(
  previousFields: readonly DetailsTranslationField[],

  currentFields: readonly DetailsTranslationField[],
): boolean {
  if (previousFields.length !== currentFields.length) {
    return true;
  }

  const previousByPath = new Map(previousFields.map((field) => [field.path, field]));

  return currentFields.some((field) => {
    const previous = previousByPath.get(field.path);

    return (
      !previous ||
      previous.original !== field.original ||
      hasBilingualTextChanged(
        createBilingualText(previous.ar, previous.en),

        createBilingualText(field.ar, field.en),
      )
    );
  });
}

// ========================================
// BUILD TEXT TRANSLATIONS
// ========================================

function getDraftPair(
  draft: AdminEventTranslationDraft,
  field: AdminEventContentField,
): BilingualText {
  return createBilingualText(draft[field].ar, draft[field].en);
}

// ========================================
// VALIDATE AND BUILD EVENT CONTENT
// ========================================

export function buildAdminEventContent(
  value: AdminEventOriginalContent,

  draft: AdminEventTranslationDraft,

  detailsFields: readonly DetailsTranslationField[] | null,

  snapshot: AdminTranslationSnapshot | null = null,
): AdminEventContentResult {
  const original = normalizeAdminEventContent(value, snapshot);

  const translations: ContentTranslations = {};

  // ========================================
  // VALIDATE ORIGINAL TITLE
  // ========================================

  if (!original.title) {
    return {
      valid: false,
      reason: 'titleRequired',
      field: 'title',
    };
  }

  // ========================================
  // VALIDATE BILINGUAL CONTENT
  // ========================================

  for (const field of CONTENT_FIELDS) {
    const source = original[field];

    const maximumLength = ADMIN_EVENT_CONTENT_LIMITS[field];

    if ((source?.length ?? 0) > maximumLength) {
      return {
        valid: false,

        reason: 'maximumLengthExceeded',

        field,

        maximumLength,
      };
    }

    const pair = getDraftPair(draft, field);

    const sourceChanged =
      !snapshot ||
      hasAdminSourceChanged(
        getSnapshotOriginalText(snapshot, field),

        source,
      );

    const translationsChanged =
      !snapshot ||
      hasBilingualTextChanged(
        getSnapshotBilingualText(snapshot, field),

        pair,
      );

    // Unchanged legacy fields do not require
    // incomplete translations to be resubmitted.

    if (snapshot && !sourceChanged && !translationsChanged) {
      continue;
    }

    const valid =
      field === 'title'
        ? isValidRequiredBilingualText(pair, maximumLength)
        : isValidOptionalBilingualText(source, pair, maximumLength);

    if (!valid) {
      return {
        valid: false,

        reason:
          field !== 'title' && normalizeAdminText(source) === null
            ? 'clearOptionalTranslations'
            : 'requiredTranslations',

        field,

        maximumLength,
      };
    }

    translations[field] = pair;
  }

  // ========================================
  // DETAILS JSON VALIDATION
  // ========================================

  const previousJson = snapshot ? getSnapshotOriginalText(snapshot, 'detailsJson') : null;

  const jsonChanged = !snapshot || previousJson !== original.detailsJson;

  const sourceFields = readDetailsTranslationFields(
    'events',

    original.detailsJson,
  );

  if (sourceFields === null) {
    // Allow unchanged legacy JSON only when it
    // is not being edited or translated.

    if (snapshot && !jsonChanged && detailsFields === null) {
      return {
        valid: true,

        original,

        translations,
      };
    }

    return {
      valid: false,

      reason: 'invalidDetailsJson',
    };
  }

  if (detailsFields === null) {
    return {
      valid: false,

      reason: 'invalidDetailsTranslation',
    };
  }

  const previousFields = snapshot ? readAdminEventDetailsTranslations(previousJson, snapshot) : [];

  const displayTextsChanged =
    !snapshot ||
    haveDetailsDisplayTextsChanged(
      'events',

      previousJson,

      original.detailsJson,
    );

  const detailsTranslationsChanged =
    !snapshot ||
    previousFields === null ||
    haveDetailsTranslationsChanged(
      previousFields,

      detailsFields,
    );

  // Rebuild translations only for new or changed
  // display text, or explicit translation edits.

  if (!snapshot || displayTextsChanged || detailsTranslationsChanged) {
    const result = buildDetailsTranslationsJson(
      'events',

      original.detailsJson,

      detailsFields,
    );

    if (!result.valid) {
      switch (result.reason) {
        case 'invalidSourceJson':
          return {
            valid: false,
            reason: 'invalidDetailsJson',
          };

        case 'incompleteTranslation':
          return {
            valid: false,
            reason: 'incompleteDetailsTranslation',
          };

        default:
          return {
            valid: false,
            reason: 'invalidDetailsTranslation',
          };
      }
    }

    // Explicit null clears obsolete translations
    // when all supported source texts are removed.

    translations.details = {
      json: result.json,
    };
  }

  return {
    valid: true,

    original,

    translations,
  };
}

// ========================================
// LOCATION VALIDATION REQUIREMENTS
// ========================================

export interface AdminEventLocationRequirements {
  venue: boolean;

  hall: boolean;
}

export function getAdminEventLocationRequirements(
  cityId: number,

  venue: string | null,

  hall: string | null,

  existingEvent: AdminEventResponse | null = null,
): AdminEventLocationRequirements {
  // All non-empty locations require translations
  // when creating an event.

  if (!existingEvent) {
    return {
      venue: normalizeAdminText(venue) !== null,

      hall: normalizeAdminText(hall) !== null,
    };
  }

  // Match the backend's exact source comparison.

  const cityChanged = existingEvent.city.id !== cityId;

  const venueChanged = existingEvent.venue !== venue;

  const hallChanged = existingEvent.hall !== hall;

  return {
    venue: normalizeAdminText(venue) !== null && (cityChanged || venueChanged),

    hall: normalizeAdminText(hall) !== null && (cityChanged || venueChanged || hallChanged),
  };
}
