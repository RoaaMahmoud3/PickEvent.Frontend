import type {
  AdminDetailsResource,
  AdminTranslationSnapshot,
  BilingualContentField,
  BilingualText,
  DetailsTranslationField,
} from '../models/admin-localization.model';

// ========================================
// CONSTANTS
// ========================================

export const MAX_DETAILS_TEXT_LENGTH = 2000;

export const MAX_DETAILS_TRANSLATIONS_LENGTH = 40000;

export const DETAILS_TRANSLATION_PATHS: Readonly<Record<AdminDetailsResource, readonly string[]>> =
  {
    events: [
      'difficulty',
      'experience_type',
      'details.activity_type',
      'details.experience_level',
      'details.equipment_included',
      'details.instruction_included',
    ],

    packages: ['experience_level'],

    sessions: ['note', 'instructions'],

    'booking-configurations': ['ticket_note', 'note', 'experience_level', 'time_note'],
  };

// ========================================
// INTERNAL MODELS
// ========================================

type JsonObject = Record<string, unknown>;

export type DetailsTranslationResult =
  | {
      valid: true;
      json: string | null;
    }
  | {
      valid: false;
      reason:
        | 'invalidSourceJson'
        | 'incompleteTranslation'
        | 'invalidTranslationField'
        | 'maximumLengthExceeded';
    };

// ========================================
// TEXT NORMALIZATION
// ========================================

export function normalizeAdminText(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export function createBilingualText(
  arabic: string | null | undefined,
  english: string | null | undefined,
): BilingualText {
  return {
    ar: normalizeAdminText(arabic),
    en: normalizeAdminText(english),
  };
}

// ========================================
// BILINGUAL VALIDATION
// ========================================

export function isValidRequiredBilingualText(
  value: BilingualText | null | undefined,
  maximumLength: number,
): boolean {
  const ar = normalizeAdminText(value?.ar);

  const en = normalizeAdminText(value?.en);

  return ar !== null && en !== null && ar.length <= maximumLength && en.length <= maximumLength;
}

export function isValidOptionalBilingualText(
  original: string | null | undefined,
  value: BilingualText | null | undefined,
  maximumLength: number,
): boolean {
  const normalizedOriginal = normalizeAdminText(original);

  if (normalizedOriginal === null) {
    return normalizeAdminText(value?.ar) === null && normalizeAdminText(value?.en) === null;
  }

  return isValidRequiredBilingualText(value, maximumLength);
}

// ========================================
// SOURCE CHANGE DETECTION
// ========================================

export function hasAdminSourceChanged(
  previous: string | null | undefined,
  current: string | null | undefined,
): boolean {
  return normalizeAdminText(previous) !== normalizeAdminText(current);
}

export function hasBilingualTextChanged(
  previous: BilingualText | null | undefined,
  current: BilingualText | null | undefined,
): boolean {
  return (
    hasAdminSourceChanged(previous?.ar, current?.ar) ||
    hasAdminSourceChanged(previous?.en, current?.en)
  );
}

// ========================================
// SNAPSHOT HELPERS
// ========================================

export function getSnapshotBilingualText(
  snapshot: AdminTranslationSnapshot,
  field: BilingualContentField,
): BilingualText {
  return createBilingualText(
    snapshot.translations[`${field}Ar`],
    snapshot.translations[`${field}En`],
  );
}

export function getSnapshotOriginalText(
  snapshot: AdminTranslationSnapshot,
  field: string,
): string | null {
  return snapshot.original[field] ?? null;
}

// ========================================
// JSON OBJECT VALIDATION
// ========================================

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJsonObject(value: string | null | undefined): JsonObject | null {
  if (!value?.trim()) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return isJsonObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isValidAdminDetailsJson(value: string | null | undefined): boolean {
  return parseJsonObject(value) !== null;
}

// ========================================
// READ NESTED JSON TEXT
// ========================================

function getNestedValue(source: unknown, path: string): unknown {
  let current = source;

  for (const segment of path.split('.')) {
    if (!isJsonObject(current) || !Object.prototype.hasOwnProperty.call(current, segment)) {
      return undefined;
    }

    current = current[segment];
  }

  return current;
}

function getNestedText(source: unknown, path: string): string | null {
  const value = getNestedValue(source, path);

  return typeof value === 'string' && value.trim() ? value : null;
}

// ========================================
// WRITE NESTED JSON TEXT
// ========================================

function setNestedText(target: JsonObject, path: string, value: string): void {
  const segments = path.split('.');

  let current = target;

  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index];

    const existing = current[segment];

    if (isJsonObject(existing)) {
      current = existing;
    } else {
      const child: JsonObject = {};

      current[segment] = child;

      current = child;
    }
  }

  current[segments[segments.length - 1]] = value;
}

// ========================================
// READ TRANSLATABLE DETAILS
// ========================================

export function readDetailsTranslationFields(
  resource: AdminDetailsResource,
  originalJson: string | null | undefined,
  translationsJson?: string | null,
): DetailsTranslationField[] | null {
  const original = parseJsonObject(originalJson);

  if (original === null) {
    return null;
  }

  const translations = parseJsonObject(translationsJson) ?? {};

  const fields: DetailsTranslationField[] = [];

  for (const path of DETAILS_TRANSLATION_PATHS[resource]) {
    const originalText = getNestedText(original, path);

    if (originalText === null) {
      continue;
    }

    fields.push({
      path,

      original: originalText,

      ar: getNestedText(translations['ar'], path) ?? '',

      en: getNestedText(translations['en'], path) ?? '',
    });
  }

  return fields;
}

// ========================================
// DETAILS SOURCE CHANGE DETECTION
// ========================================

export function haveDetailsDisplayTextsChanged(
  resource: AdminDetailsResource,
  previousJson: string | null | undefined,
  currentJson: string | null | undefined,
): boolean {
  const previous = readDetailsTranslationFields(resource, previousJson);

  const current = readDetailsTranslationFields(resource, currentJson);

  if (previous === null || current === null) {
    return true;
  }

  if (previous.length !== current.length) {
    return true;
  }

  const previousTexts = new Map(previous.map((field) => [field.path, field.original]));

  return current.some((field) => previousTexts.get(field.path) !== field.original);
}

// ========================================
// BUILD BILINGUAL DETAILS JSON
// ========================================

export function buildDetailsTranslationsJson(
  resource: AdminDetailsResource,
  originalJson: string | null | undefined,
  fields: readonly DetailsTranslationField[],
): DetailsTranslationResult {
  const sourceFields = readDetailsTranslationFields(resource, originalJson);

  if (sourceFields === null) {
    return {
      valid: false,
      reason: 'invalidSourceJson',
    };
  }

  const sourceByPath = new Map(sourceFields.map((field) => [field.path, field.original]));

  const fieldsByPath = new Map<string, DetailsTranslationField>();

  // Reject unknown, duplicate or outdated fields.

  for (const field of fields) {
    if (
      !sourceByPath.has(field.path) ||
      fieldsByPath.has(field.path) ||
      sourceByPath.get(field.path) !== field.original
    ) {
      return {
        valid: false,
        reason: 'invalidTranslationField',
      };
    }

    fieldsByPath.set(field.path, field);
  }

  if (sourceFields.length === 0) {
    return {
      valid: true,
      json: null,
    };
  }

  const arabic: JsonObject = {};

  const english: JsonObject = {};

  for (const sourceField of sourceFields) {
    const field = fieldsByPath.get(sourceField.path);

    const ar = normalizeAdminText(field?.ar);

    const en = normalizeAdminText(field?.en);

    if (ar === null || en === null) {
      return {
        valid: false,
        reason: 'incompleteTranslation',
      };
    }

    if (ar.length > MAX_DETAILS_TEXT_LENGTH || en.length > MAX_DETAILS_TEXT_LENGTH) {
      return {
        valid: false,
        reason: 'maximumLengthExceeded',
      };
    }

    setNestedText(arabic, sourceField.path, ar);

    setNestedText(english, sourceField.path, en);
  }

  const json = JSON.stringify({
    ar: arabic,
    en: english,
  });

  if (json.length > MAX_DETAILS_TRANSLATIONS_LENGTH) {
    return {
      valid: false,
      reason: 'maximumLengthExceeded',
    };
  }

  return {
    valid: true,
    json,
  };
}
