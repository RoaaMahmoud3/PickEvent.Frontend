import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';

import type { TranslationKey } from '../../../../core/localization/translations';

import type { Language } from '../../../../core/services/language.service';

import type {
  AdminDetailsResource,
  AdminTranslationSnapshot,
  ContentTranslations,
  DetailsTranslationField,
} from '../models/admin-localization.model';

import {
  normalizeAdminText,
  readDetailsTranslationFields,
  buildDetailsTranslationsJson,
  haveDetailsDisplayTextsChanged,
  hasBilingualTextChanged,
} from './admin-localization.helper';

// ========================================
// COMMON VALIDATION
// ========================================

export const MAX_ADMIN_INT = 2147483647;

export function validAdminId(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= MAX_ADMIN_INT;
}

export function validInventory(capacity: number | null, price: number | null): boolean {
  return (
    capacity !== null &&
    validAdminId(capacity) &&
    price !== null &&
    Number.isFinite(price) &&
    price >= 0
  );
}

// ========================================
// ORIGINAL CONTENT PRESERVATION
// ========================================

export function preserveOriginal(
  value: string | null | undefined,
  previous?: string | null,
): string | null {
  return previous !== undefined && (value ?? '') === (previous ?? '')
    ? previous
    : normalizeAdminText(value);
}

// ========================================
// HTTP ERROR HELPERS
// ========================================

export function retryableAdminError(error: unknown): boolean {
  return (
    !(error instanceof HttpErrorResponse) ||
    error.status === 0 ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500
  );
}

export function uncertainAdminWrite(error: unknown): boolean {
  return (
    !(error instanceof HttpErrorResponse) ||
    error.status === 0 ||
    error.status === 408 ||
    error.status >= 500 ||
    (error.status >= 200 && error.status < 300)
  );
}

// ========================================
// LOCALIZED API ERRORS
// ========================================

export function adminOperationError(error: unknown, fallback: TranslationKey): TranslationKey {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (error.status === 401) {
    return 'admin.common.sessionExpired';
  }

  if (error.status === 403) {
    return 'admin.common.forbidden';
  }

  switch (error.error?.title) {
    case 'Booking.NotFound':
      return 'admin.ops.bookingNotFound';

    case 'Event.NotFound':
    case 'EventSession.NotFound':
    case 'EventTicketPackage.NotFound':
    case 'Localization.NotFound':
      return 'admin.ops.notFound';

    case 'Localization.StaleVersion':
    case 'Localization.ConcurrentUpdate':
      return 'admin.content.conflict';

    case 'EventSession.NotManual':
    case 'Localization.GeneratedSession':
      return 'admin.ops.generatedHint';

    case 'EventSession.CapacityTooLow':
    case 'EventTicketPackage.InvalidCapacity':
      return 'admin.ops.capacityTooLow';

    case 'Localization.VenueTranslationRequired':
      return 'admin.location.venueRequired';

    case 'Localization.HallTranslationRequired':
      return 'admin.location.hallRequired';

    case 'Localization.BothLanguagesRequired':
      return 'admin.content.bothLanguagesRequired';

    case 'Localization.InvalidDetailsJson':
      return 'admin.ops.invalidDetails';

    case 'Localization.IncompleteDetailsTranslation':
      return 'admin.ops.incompleteDetails';

    case 'Localization.InvalidValue':
    case 'Localization.UnknownField':
      return 'admin.content.invalidTranslation';

    case 'PackageSession.EventMismatch':
      return 'admin.ops.linkMismatch';

    case 'PackageSession.AlreadyLinked':
    case 'PackageSession.NotFound':
      return 'admin.ops.linkConflict';

    default:
      return error.status === 404 ? 'admin.ops.notFound' : fallback;
  }
}

// ========================================
// STATUS LOCALIZATION
// ========================================

export function adminStatusKey(status: string | null): TranslationKey {
  switch (status) {
    case 'Pending':
    case 'Confirmed':
    case 'Expired':
    case 'Paid':
    case 'Failed':
    case 'Active':
    case 'Archived':
      return `admin.ops.${status}` as const;

    case null:
      return 'admin.ops.noPayment';

    default:
      return 'common.unknown';
  }
}

// ========================================
// DATE & TIME FORMATTING
// ========================================

// Session timestamps without an offset are Cairo
// wall-clock values.
//
// Booking CreatedAt without an offset is a UTC instant.

export function formatAdminDateTime(
  value: string | null,
  language: Language,
  kind: 'wall' | 'utc',
): string {
  if (!value) {
    return '';
  }

  const offset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);

  const timestamp = Date.parse(offset ? value : `${value}Z`);

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-EG', {
    timeZone: kind === 'wall' && !offset ? 'UTC' : 'Africa/Cairo',

    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(timestamp);
}

// ========================================
// DATETIME-LOCAL INPUT
// ========================================

export function toWallDateTimeInput(value: string | null): string {
  if (!value) {
    return '';
  }

  if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
    return value.slice(0, 19);
  }

  const timestamp = Date.parse(value);

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(timestamp);

  const part = (name: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === name)?.value ?? '';

  return (
    `${part('year')}-${part('month')}-${part('day')}` +
    `T${part('hour')}:${part('minute')}:${part('second')}`
  );
}

// ========================================
// DATETIME VALIDATION
// ========================================

export function wallDateTimeKey(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const raw = value.length === 16 ? `${value}:00` : value;

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(raw) || raw.startsWith('0000-')) {
    return null;
  }

  const date = new Date(`${raw}Z`);

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === raw ? raw : null;
}

export function preserveWallDateTime(value: string | null, previous: string | null): string | null {
  const key = wallDateTimeKey(value);

  return key && previous && key === wallDateTimeKey(toWallDateTimeInput(previous)) ? previous : key;
}

// ========================================
// TRANSLATION SNAPSHOT VALIDATION
// ========================================

export function matchingAdminSnapshot(
  snapshot: AdminTranslationSnapshot,
  resource: 'sessions' | 'packages',
  id: number,
  original: Record<string, string | null>,
  translated: Record<string, string | null>,
): boolean {
  const matches = (a: Record<string, string | null>, b: Record<string, string | null>) =>
    Object.entries(b).every(
      ([key, value]) => Object.prototype.hasOwnProperty.call(a, key) && a[key] === value,
    );

  return (
    snapshot.resource === resource &&
    snapshot.id === id &&
    !!snapshot.version?.trim() &&
    matches(snapshot.original, original) &&
    matches(snapshot.translations, translated)
  );
}

// ========================================
// SHARED DETAILS TRANSLATION DRAFT
// ========================================

export class AdminDetailsDraft {
  readonly fields = signal<DetailsTranslationField[] | null>([]);

  private lastValid: DetailsTranslationField[] = [];

  constructor(private readonly resource: AdminDetailsResource) {}

  // ========================================
  // INITIALIZE DRAFT
  // ========================================

  reset(original: string | null, translated?: string | null): void {
    const fields = readDetailsTranslationFields(this.resource, original, translated);

    this.fields.set(fields);

    this.lastValid = fields ?? [];
  }

  // ========================================
  // SYNCHRONIZE ORIGINAL JSON
  // ========================================

  sync(json: string | null): void {
    const fields = readDetailsTranslationFields(this.resource, json);

    if (fields === null) {
      this.fields.set(null);

      return;
    }

    const updated = fields.map((field) => {
      const old = this.lastValid.find(
        (f) => f.path === field.path && f.original === field.original,
      );

      return old
        ? {
            ...field,
            ar: old.ar,
            en: old.en,
          }
        : {
            ...field,
            ar: '',
            en: '',
          };
    });

    this.fields.set(updated);

    this.lastValid = updated;
  }

  // ========================================
  // UPDATE TRANSLATION FIELD
  // ========================================

  update(path: string, language: 'ar' | 'en', value: string): void {
    const fields = this.fields();

    if (fields === null) {
      return;
    }

    const updated = fields.map((field) =>
      field.path === path
        ? {
            ...field,
            [language]: value,
          }
        : field,
    );

    this.fields.set(updated);

    this.lastValid = updated;
  }

  // ========================================
  // BUILD TRANSLATION PAYLOAD
  // ========================================

  build(
    json: string | null,
    snapshot: AdminTranslationSnapshot | null,
  ):
    | {
        valid: true;
        translations: ContentTranslations;
      }
    | {
        valid: false;
        error: TranslationKey;
      } {
    const fields = this.fields();

    const previous = snapshot?.original['detailsJson'] ?? null;

    const old = readDetailsTranslationFields(
      this.resource,
      previous,
      snapshot?.translations['detailsTranslationsJson'],
    );

    // Preserve unchanged legacy JSON.
    if (fields === null) {
      return snapshot && previous === json && old === null
        ? {
            valid: true,
            translations: {},
          }
        : {
            valid: false,
            error: 'admin.ops.invalidDetails',
          };
    }

    const changed =
      !snapshot ||
      old === null ||
      old.length !== fields.length ||
      fields.some((field) => {
        const previousField = old?.find((p) => p.path === field.path);

        return (
          !previousField ||
          previousField.original !== field.original ||
          hasBilingualTextChanged(previousField, field)
        );
      });

    const displayChanged =
      !snapshot || haveDetailsDisplayTextsChanged(this.resource, previous, json);

    // ========================================
    // UNCHANGED CONTENT
    // ========================================

    if (snapshot && !changed && !displayChanged) {
      if (previous !== json && snapshot.translations['detailsTranslationsJson']?.trim()) {
        const rebuilt = buildDetailsTranslationsJson(this.resource, json, fields);

        if (!rebuilt.valid) {
          return {
            valid: false,
            error: 'admin.ops.incompleteDetails',
          };
        }

        return {
          valid: true,
          translations: {
            details: {
              json: rebuilt.json,
            },
          },
        };
      }

      return {
        valid: true,
        translations: {},
      };
    }

    // ========================================
    // NEW OR MODIFIED CONTENT
    // ========================================

    const result = buildDetailsTranslationsJson(this.resource, json, fields);

    if (!result.valid) {
      return {
        valid: false,

        error:
          result.reason === 'invalidSourceJson'
            ? 'admin.ops.invalidDetails'
            : result.reason === 'incompleteTranslation'
              ? 'admin.ops.incompleteDetails'
              : 'admin.ops.invalidDetailsTranslation',
      };
    }

    return {
      valid: true,

      translations: {
        details: {
          json: result.json,
        },
      },
    };
  }
}
