import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, ReactiveFormsModule, ValidatorFn } from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';

import { catchError, concatMap, distinctUntilChanged, finalize, map, of, throwError } from 'rxjs';

import { LucideArrowLeft, LucideCalendarClock, LucideSave } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import type {
  AdminBookingConfigurationRequest,
  AdminBookingConfigurationResponse,
  BookingModel,
  PricingType,
} from '../../models/admin-booking-configuration.model';

import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';

import { AdminTranslationsService } from '../../../localization/services/admin-translations.service';

import type {
  AdminTranslationSnapshot,
  ContentTranslations,
  DetailsTranslationField,
} from '../../../localization/models/admin-localization.model';

import {
  normalizeAdminText,
  readDetailsTranslationFields,
  haveDetailsDisplayTextsChanged,
  hasBilingualTextChanged,
  buildDetailsTranslationsJson,
} from '../../../localization/helpers/admin-localization.helper';

// ========================================
// CONSTANTS
// ========================================

const RESOURCE = 'booking-configurations' as const;

const MAX_INT = 2147483647;

// ========================================
// NUMERIC VALIDATION
// ========================================

const optionalPositiveInteger: ValidatorFn = (control) => {
  const value: unknown = control.value;

  if (value === null || value === undefined) {
    return null;
  }

  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_INT
    ? null
    : { positiveInteger: true };
};

// ========================================
// INTERNAL MODELS
// ========================================

type NumericField =
  'durationMinutes' | 'slotIntervalMinutes' | 'minPeople' | 'maxPeople' | 'peopleIncluded';

interface NumericFieldOption {
  name: NumericField;

  label: TranslationKey;

  example: number;
}

interface ConfigurationLoadResult {
  configuration: AdminBookingConfigurationResponse | null;

  snapshot: AdminTranslationSnapshot | null;
}

type DetailsPayloadResult =
  | {
      valid: true;

      translations?: ContentTranslations;
    }
  | {
      valid: false;

      error: TranslationKey;
    };

@Component({
  selector: 'app-admin-booking-configuration',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    AdminHelpComponent,
    LucideArrowLeft,
    LucideCalendarClock,
    LucideSave,
  ],
  templateUrl: './admin-booking-configuration.component.html',
  styleUrl: './admin-booking-configuration.component.css',
})
export class AdminBookingConfigurationComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly bookingConfigurationService = inject(AdminBookingConfigurationService);

  private readonly translationsService = inject(AdminTranslationsService);

  private readonly feedback = inject(UiFeedbackService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);

  readonly isLoading = signal(false);

  readonly isSaving = signal(false);

  readonly isReady = signal(false);

  readonly canRetry = signal(false);

  private requestId = 0;

  private readonly configuration = signal<AdminBookingConfigurationResponse | null>(null);

  private readonly snapshot = signal<AdminTranslationSnapshot | null>(null);

  readonly isEditMode = computed(() => this.configuration() !== null);

  // ========================================
  // ERROR STATE
  // ========================================

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  private readonly saveErrorKey = signal<TranslationKey | null>(null);

  readonly saveErrorMessage = computed(() => {
    const key = this.saveErrorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly reloadRequired = signal(false);

  readonly peopleRangeError = signal(false);

  readonly openingHoursError = signal(false);

  readonly isSaveDisabled = computed(
    () => !this.isReady() || this.isLoading() || this.isSaving() || this.reloadRequired(),
  );

  // ========================================
  // BOOKING MODEL OPTIONS
  // ========================================

  readonly bookingModels: readonly BookingModel[] = [
    'BowlingGame',
    'Card',
    'EventTicket',
    'Reservation',
    'Session',
    'TimeSlot',
    'Ticket',
  ];

  readonly pricingTypes: readonly PricingType[] = [
    'ActivityPackages',
    'CreditPackage',
    'EntryPlusPerRide',
    'EntryPlusRidesBalance',
    'FreeEntry',
    'GeneralEntryTicket',
    'PerActivityTicket',
    'PerPerson',
    'PerPersonPerGame',
    'PerSession',
    'SessionTicket',
    'TieredDayTicket',
    'VisitorCategoryTicket',
  ];

  bookingModelLabel(model: BookingModel): TranslationKey {
    return `admin.config.model.${model}` as const;
  }

  pricingTypeLabel(type: PricingType): TranslationKey {
    return `admin.config.pricing.${type}` as const;
  }

  // ========================================
  // NUMERIC FIELD OPTIONS
  // ========================================

  readonly timingFields: readonly NumericFieldOption[] = [
    {
      name: 'durationMinutes',

      label: 'admin.config.durationMinutes',

      example: 60,
    },
    {
      name: 'slotIntervalMinutes',

      label: 'admin.config.slotIntervalMinutes',

      example: 30,
    },
  ];

  readonly peopleFields: readonly NumericFieldOption[] = [
    {
      name: 'minPeople',

      label: 'admin.config.minPeople',

      example: 1,
    },
    {
      name: 'maxPeople',

      label: 'admin.config.maxPeople',

      example: 10,
    },
    {
      name: 'peopleIncluded',

      label: 'admin.config.peopleIncluded',

      example: 2,
    },
  ];

  // ========================================
  // FORM
  // ========================================

  readonly form = this.fb.group({
    bookingModel: this.fb.control<BookingModel | ''>(''),

    pricingType: this.fb.control<PricingType | ''>(''),

    durationMinutes: this.fb.control<number | null>(null, optionalPositiveInteger),

    slotIntervalMinutes: this.fb.control<number | null>(null, optionalPositiveInteger),

    minPeople: this.fb.control<number | null>(null, optionalPositiveInteger),

    maxPeople: this.fb.control<number | null>(null, optionalPositiveInteger),

    peopleIncluded: this.fb.control<number | null>(null, optionalPositiveInteger),

    requiresTimeSlot: this.fb.control(false, {
      nonNullable: true,
    }),

    openingHoursJson: this.fb.control<string | null>(null),

    detailsJson: this.fb.control<string | null>(null),
  });

  // ========================================
  // DETAILS TRANSLATION STATE
  // ========================================

  readonly detailsFields = signal<DetailsTranslationField[] | null>([]);

  private lastValidDetailsFields: DetailsTranslationField[] = [];

  readonly translationLanguages = [
    {
      code: 'ar',

      direction: 'rtl',

      label: 'admin.content.arabic',
    },
    {
      code: 'en',

      direction: 'ltr',

      label: 'admin.content.english',
    },
  ] as const;

  readonly detailsLabels: Readonly<Record<string, TranslationKey>> = {
    ticket_note: 'admin.config.details.ticketNote',

    note: 'admin.config.details.note',

    experience_level: 'admin.config.details.experienceLevel',

    time_note: 'admin.config.details.timeNote',
  };

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => {
    const t = (key: TranslationKey) => this.translation.t(key);

    return [
      {
        title: t('admin.config.bookingSetup'),

        items: [
          {
            title: t('admin.config.bookingModel'),

            description: t('admin.config.guide.bookingModel'),
          },
          {
            title: t('admin.config.pricingType'),

            description: t('admin.config.guide.pricingType'),
          },
          {
            title: t('admin.config.requiresTimeSlot'),

            description: t('admin.config.guide.timeSlot'),
          },
        ],
      },
      {
        title: t('admin.config.timing'),

        items: [
          {
            title: t('admin.config.durationMinutes'),

            description: t('admin.config.guide.duration'),
          },
          {
            title: t('admin.config.slotIntervalMinutes'),

            description: t('admin.config.guide.interval'),
          },
          {
            title: t('admin.config.openingHours'),

            description: t('admin.config.guide.openingHours'),
          },
        ],
      },
      {
        title: t('admin.config.peopleCapacity'),

        items: [
          {
            title: t('admin.config.minPeople'),

            description: t('admin.config.guide.minPeople'),
          },
          {
            title: t('admin.config.maxPeople'),

            description: t('admin.config.guide.maxPeople'),
          },
          {
            title: t('admin.config.peopleIncluded'),

            description: t('admin.config.guide.peopleIncluded'),
          },
        ],
      },
      {
        title: t('admin.config.advanced'),

        items: [
          {
            title: t('admin.config.details'),

            description: t('admin.config.detailsTranslationsHint'),
          },
          {
            title: t('common.save'),

            description: t('admin.config.guide.createUpdate'),
          },
        ],
      },
      {
        title: t('admin.events.guide.bookingTitle'),

        items: [
          {
            title: t('admin.events.recurrence'),

            description: t('admin.config.guide.recurrence'),
          },
          {
            title: t('admin.events.sessions'),

            description: t('admin.config.guide.sessions'),
          },
          {
            title: t('admin.events.ticketPackages'),

            description: t('admin.config.guide.packages'),
          },
        ],
      },
    ];
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.updatePeopleRangeError();
    });

    this.form.controls.openingHoursJson.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.openingHoursError.set(false);
      });

    this.form.controls.detailsJson.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((json) => {
        this.synchronizeDetailsFields(json);
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),

        distinctUntilChanged(),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rawId) => {
        const id = rawId ? Number(rawId) : NaN;

        // Invalidate callbacks belonging to the previous event.
        ++this.requestId;

        this.eventId.set(null);

        this.isLoading.set(false);

        this.isSaving.set(false);

        this.isReady.set(false);

        this.canRetry.set(false);

        this.errorKey.set(null);

        this.saveErrorKey.set(null);

        this.reloadRequired.set(false);

        this.configuration.set(null);

        this.snapshot.set(null);

        this.resetForm();

        if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_INT) {
          this.errorKey.set('admin.config.invalidId');

          return;
        }

        this.eventId.set(id);

        this.loadBookingConfiguration();
      });
  }

  // ========================================
  // LOAD CONFIGURATION
  // ========================================

  loadBookingConfiguration(): void {
    const eventId = this.eventId();

    if (eventId === null || this.isLoading() || this.isSaving()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);

    this.isReady.set(false);

    this.canRetry.set(false);

    this.errorKey.set(null);

    this.saveErrorKey.set(null);

    this.reloadRequired.set(false);

    this.configuration.set(null);

    this.snapshot.set(null);

    this.bookingConfigurationService
      .getBookingConfiguration(eventId)
      .pipe(
        // Only this exact missing-configuration response
        // is treated as a valid create scenario.
        catchError((error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            error.status === 404 &&
            error.error?.title === 'EventBookingConfiguration.NotFound'
          ) {
            return of(null);
          }

          return throwError(() => error);
        }),

        concatMap((configuration) => {
          if (configuration === null) {
            return of<ConfigurationLoadResult>({
              configuration: null,

              snapshot: null,
            });
          }

          // IMPORTANT:
          // The snapshot uses configuration.id,
          // not configuration.eventId.
          return this.translationsService.getTranslations(RESOURCE, configuration.id).pipe(
            map((snapshot): ConfigurationLoadResult => ({
              configuration,

              snapshot,
            })),
          );
        }),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ configuration, snapshot }) => {
          if (!this.isCurrentRequest(requestId, eventId)) {
            return;
          }

          if (configuration === null) {
            this.resetForm();

            this.isReady.set(true);

            this.isLoading.set(false);

            return;
          }

          if (snapshot === null || !this.isMatchingSnapshot(configuration, snapshot, eventId)) {
            this.isLoading.set(false);

            this.canRetry.set(true);

            this.errorKey.set('admin.content.snapshotMismatch');

            return;
          }

          this.configuration.set(configuration);

          this.snapshot.set(snapshot);

          this.populateForm(configuration, snapshot);

          this.isReady.set(true);

          this.isLoading.set(false);
        },

        error: (error: unknown) => {
          if (!this.isCurrentRequest(requestId, eventId)) {
            return;
          }

          console.error('Failed to load booking configuration:', error);

          this.isLoading.set(false);

          this.isReady.set(false);

          this.errorKey.set(this.resolveErrorKey(error, 'admin.config.loadError'));

          // A missing snapshot must not switch the
          // configuration into create mode.
          this.canRetry.set(
            !(error instanceof HttpErrorResponse) ||
              error.status === 0 ||
              error.status === 408 ||
              error.status === 429 ||
              error.status >= 500 ||
              (error.status === 404 && error.error?.title !== 'Event.NotFound'),
          );
        },
      });
  }

  // ========================================
  // REQUEST GUARD
  // ========================================

  private isCurrentRequest(requestId: number, eventId: number): boolean {
    return requestId === this.requestId && eventId === this.eventId();
  }

  // ========================================
  // SNAPSHOT VALIDATION
  // ========================================

  private isMatchingSnapshot(
    configuration: AdminBookingConfigurationResponse,
    snapshot: AdminTranslationSnapshot,
    eventId: number,
  ): boolean {
    return (
      configuration.eventId === eventId &&
      snapshot.resource === RESOURCE &&
      snapshot.id === configuration.id &&
      !!snapshot.version?.trim() &&
      Object.prototype.hasOwnProperty.call(snapshot.original, 'detailsJson') &&
      Object.prototype.hasOwnProperty.call(snapshot.translations, 'detailsTranslationsJson') &&
      snapshot.original['detailsJson'] === configuration.detailsJson &&
      snapshot.translations['detailsTranslationsJson'] ===
        (configuration.detailsTranslationsJson ?? null)
    );
  }

  // ========================================
  // POPULATE FORM
  // ========================================

  private populateForm(
    configuration: AdminBookingConfigurationResponse,

    snapshot: AdminTranslationSnapshot,
  ): void {
    this.form.reset(
      {
        bookingModel: configuration.bookingModel ?? '',

        pricingType: configuration.pricingType ?? '',

        durationMinutes: configuration.durationMinutes,

        slotIntervalMinutes: configuration.slotIntervalMinutes,

        minPeople: configuration.minPeople,

        maxPeople: configuration.maxPeople,

        peopleIncluded: configuration.peopleIncluded,

        requiresTimeSlot: configuration.requiresTimeSlot,

        openingHoursJson: configuration.openingHoursJson,

        detailsJson: configuration.detailsJson,
      },
      {
        emitEvent: false,
      },
    );

    const fields = readDetailsTranslationFields(
      RESOURCE,

      configuration.detailsJson,

      snapshot.translations['detailsTranslationsJson'],
    );

    this.detailsFields.set(fields);

    this.lastValidDetailsFields = fields ?? [];

    this.peopleRangeError.set(false);

    this.openingHoursError.set(false);
  }

  // ========================================
  // RESET FORM
  // ========================================

  private resetForm(): void {
    this.form.reset(
      {
        bookingModel: '',

        pricingType: '',

        durationMinutes: null,

        slotIntervalMinutes: null,

        minPeople: null,

        maxPeople: null,

        peopleIncluded: null,

        requiresTimeSlot: false,

        openingHoursJson: null,

        detailsJson: null,
      },
      {
        emitEvent: false,
      },
    );

    this.detailsFields.set([]);

    this.lastValidDetailsFields = [];

    this.peopleRangeError.set(false);

    this.openingHoursError.set(false);
  }

  // ========================================
  // RETRY AND EXPLICIT RELOAD
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isSaving()) {
      return;
    }

    this.loadBookingConfiguration();
  }

  reloadLatestConfiguration(): void {
    if (!this.reloadRequired() || this.isLoading() || this.isSaving()) {
      return;
    }

    // Reloading is an explicit discard action.
    // Never automatically retry a conflicting write.
    this.loadBookingConfiguration();
  }

  // ========================================
  // PEOPLE RANGE VALIDATION
  // ========================================

  private updatePeopleRangeError(): void {
    const { minPeople, maxPeople } = this.form.getRawValue();

    this.peopleRangeError.set(minPeople !== null && maxPeople !== null && maxPeople < minPeople);
  }

  // ========================================
  // PRESERVE ORIGINAL JSON
  // ========================================

  private preserveOriginalJson(
    value: string | null,

    previous: string | null,
  ): string | null {
    if (this.isEditMode() && (value ?? '') === (previous ?? '')) {
      return previous;
    }

    return normalizeAdminText(value);
  }

  // ========================================
  // OPENING HOURS VALIDATION
  // ========================================

  private isValidOpeningHours(value: string | null): boolean {
    if (!value?.trim()) {
      return true;
    }

    try {
      JSON.parse(value);

      return true;
    } catch {
      return false;
    }
  }

  // ========================================
  // SYNCHRONIZE DETAILS TRANSLATIONS
  // ========================================

  private synchronizeDetailsFields(json: string | null): void {
    const fields = readDetailsTranslationFields(
      RESOURCE,

      json,
    );

    if (fields === null) {
      // Keep the last valid draft while the
      // user is typing an incomplete JSON object.
      this.detailsFields.set(null);

      return;
    }

    const previousByPath = new Map(this.lastValidDetailsFields.map((field) => [field.path, field]));

    const updated = fields.map((field) => {
      const previous = previousByPath.get(field.path);

      if (previous && previous.original === field.original) {
        return {
          ...field,

          ar: previous.ar,

          en: previous.en,
        };
      }

      // Changed source text requires new translations.
      return {
        ...field,

        ar: '',

        en: '',
      };
    });

    this.detailsFields.set(updated);

    this.lastValidDetailsFields = updated;
  }

  // ========================================
  // EDIT TRANSLATED DETAILS
  // ========================================

  updateDetailsTranslation(
    path: string,

    language: 'ar' | 'en',

    value: string,
  ): void {
    if (this.isSaveDisabled()) {
      return;
    }

    const fields = this.detailsFields();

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

    this.detailsFields.set(updated);

    this.lastValidDetailsFields = updated;
  }

  // ========================================
  // DETAILS TRANSLATION CHANGE DETECTION
  // ========================================

  private haveTranslationsChanged(
    previous: readonly DetailsTranslationField[],

    current: readonly DetailsTranslationField[],
  ): boolean {
    if (previous.length !== current.length) {
      return true;
    }

    const previousByPath = new Map(previous.map((field) => [field.path, field]));

    return current.some((field) => {
      const old = previousByPath.get(field.path);

      return (
        !old ||
        old.original !== field.original ||
        hasBilingualTextChanged(
          {
            ar: old.ar,

            en: old.en,
          },
          {
            ar: field.ar,

            en: field.en,
          },
        )
      );
    });
  }

  // ========================================
  // BUILD DETAILS TRANSLATIONS
  // ========================================

  private buildDetailsPayload(
    detailsJson: string | null,

    configuration: AdminBookingConfigurationResponse | null,

    snapshot: AdminTranslationSnapshot | null,
  ): DetailsPayloadResult {
    const previousJson = configuration?.detailsJson ?? null;

    const isCreate = configuration === null;

    const jsonChanged = previousJson !== detailsJson;

    const fields = this.detailsFields();

    if (fields === null) {
      // Preserve unchanged legacy JSON.
      // New or modified JSON must be a valid object.
      if (!isCreate && !jsonChanged) {
        return {
          valid: true,
        };
      }

      return {
        valid: false,

        error: 'admin.config.invalidDetails',
      };
    }

    const previousFields = readDetailsTranslationFields(
      RESOURCE,

      previousJson,

      snapshot?.translations['detailsTranslationsJson'],
    );

    const displayChanged =
      isCreate ||
      haveDetailsDisplayTextsChanged(
        RESOURCE,

        previousJson,

        detailsJson,
      );

    const translationsChanged =
      isCreate ||
      previousFields === null ||
      this.haveTranslationsChanged(
        previousFields,

        fields,
      );

    const storedTranslations = snapshot?.translations['detailsTranslationsJson'];

    // Avoid overwriting unchanged legacy translations.
    if (!isCreate && !displayChanged && !translationsChanged) {
      // When technical JSON changes, rebuild an existing
      // complete translation if possible. Otherwise let
      // the backend validate the retained legacy content.
      if (jsonChanged && storedTranslations?.trim()) {
        const rebuilt = buildDetailsTranslationsJson(
          RESOURCE,

          detailsJson,

          fields,
        );

        if (rebuilt.valid) {
          return {
            valid: true,

            translations: {
              details: {
                json: rebuilt.json,
              },
            },
          };
        }
      }

      return {
        valid: true,
      };
    }

    const result = buildDetailsTranslationsJson(
      RESOURCE,

      detailsJson,

      fields,
    );

    if (!result.valid) {
      const errors = {
        invalidSourceJson: 'admin.config.invalidDetails',

        incompleteTranslation: 'admin.config.incompleteDetails',

        invalidTranslationField: 'admin.config.invalidDetailsTranslation',

        maximumLengthExceeded: 'admin.config.invalidDetailsTranslation',
      } as const;

      return {
        valid: false,

        error: errors[result.reason],
      };
    }

    return {
      valid: true,

      translations: {
        details: {
          // Explicit null clears obsolete translations.
          json: result.json,
        },
      },
    };
  }

  // ========================================
  // SAVE CONFIGURATION
  // ========================================

  save(): void {
    const eventId = this.eventId();

    if (eventId === null || this.isSaveDisabled()) {
      return;
    }

    this.form.markAllAsTouched();

    this.saveErrorKey.set(null);

    this.updatePeopleRangeError();

    if (this.form.invalid || this.peopleRangeError()) {
      return;
    }

    const value = this.form.getRawValue();

    const configuration = this.configuration();

    const snapshot = this.snapshot();

    const wasEditMode = configuration !== null;

    if (wasEditMode && (!snapshot || !snapshot.version?.trim())) {
      this.reloadRequired.set(true);

      this.saveErrorKey.set('admin.content.conflict');

      return;
    }

    const bookingModel = value.bookingModel || null;

    const pricingType = value.pricingType || null;

    // Keep enum values unchanged regardless of language.
    if (
      (bookingModel !== null && !this.bookingModels.includes(bookingModel)) ||
      (pricingType !== null && !this.pricingTypes.includes(pricingType))
    ) {
      this.feedback.warning(this.translation.t('admin.config.invalidOptions'));

      return;
    }

    // ========================================
    // ORIGINAL JSON VALIDATION
    // ========================================

    const openingHoursJson = this.preserveOriginalJson(
      value.openingHoursJson,

      configuration?.openingHoursJson ?? null,
    );

    const detailsJson = this.preserveOriginalJson(
      value.detailsJson,

      configuration?.detailsJson ?? null,
    );

    const openingHoursChanged =
      !wasEditMode || openingHoursJson !== configuration?.openingHoursJson;

    if (openingHoursChanged && !this.isValidOpeningHours(openingHoursJson)) {
      this.openingHoursError.set(true);

      this.form.controls.openingHoursJson.markAsTouched();

      return;
    }

    const detailsPayload = this.buildDetailsPayload(
      detailsJson,

      configuration,

      snapshot,
    );

    if (!detailsPayload.valid) {
      this.saveErrorKey.set(detailsPayload.error);

      this.feedback.warning(this.translation.t(detailsPayload.error));

      return;
    }

    // ========================================
    // BUILD REQUEST
    // ========================================

    const payload: AdminBookingConfigurationRequest = {
      bookingModel,

      pricingType,

      durationMinutes: value.durationMinutes,

      slotIntervalMinutes: value.slotIntervalMinutes,

      minPeople: value.minPeople,

      maxPeople: value.maxPeople,

      peopleIncluded: value.peopleIncluded,

      requiresTimeSlot: value.requiresTimeSlot,

      openingHoursJson,

      detailsJson,

      ...(detailsPayload.translations
        ? {
            translations: detailsPayload.translations,
          }
        : {}),

      ...(wasEditMode && snapshot
        ? {
            expectedVersion: snapshot.version,
          }
        : {}),
    };

    const requestId = this.requestId;

    const request$ = wasEditMode
      ? this.bookingConfigurationService.updateBookingConfiguration(eventId, payload)
      : this.bookingConfigurationService.createBookingConfiguration(eventId, payload);

    this.isSaving.set(true);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.isCurrentRequest(requestId, eventId)) {
            this.isSaving.set(false);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!this.isCurrentRequest(requestId, eventId)) {
            return;
          }

          this.isSaving.set(false);

          this.feedback.success(
            this.translation.t(wasEditMode ? 'admin.config.updated' : 'admin.config.created'),
          );

          // Refresh the saved configuration and its
          // current version before allowing another edit.
          this.loadBookingConfiguration();
        },

        error: (error: unknown) => {
          if (!this.isCurrentRequest(requestId, eventId)) {
            return;
          }

          this.handleSaveError(error);
        },
      });
  }

  // ========================================
  // SAVE ERROR HANDLING
  // ========================================

  private handleSaveError(error: unknown): void {
    console.error('Failed to save booking configuration:', error);

    const uncertain =
      !(error instanceof HttpErrorResponse) ||
      error.status === 0 ||
      error.status === 408 ||
      error.status >= 500 ||
      (error.status >= 200 && error.status < 300);

    if (uncertain) {
      // The write may already have been committed.
      this.reloadRequired.set(true);

      this.saveErrorKey.set('admin.config.uncertain');

      this.feedback.warning(this.translation.t('admin.config.uncertain'));

      return;
    }

    const key = this.resolveErrorKey(
      error,
      error.status === 409 ? 'admin.content.conflict' : 'admin.config.saveError',
    );

    if (error.status === 409 || error.status === 404) {
      // Preserve the draft and block another write
      // until the admin explicitly reloads.
      this.reloadRequired.set(true);
    }

    this.saveErrorKey.set(key);

    this.feedback.error(this.translation.t(key));
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    if (this.isSaving()) {
      return;
    }

    void this.router.navigate(['/admin/events']);
  }

  // ========================================
  // LOCALIZED ERRORS
  // ========================================

  private resolveErrorKey(
    error: unknown,

    fallback: TranslationKey,
  ): TranslationKey {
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
      case 'Event.NotFound':
        return 'admin.config.eventNotFound';

      case 'EventBookingConfiguration.AlreadyExists':
        return 'admin.config.alreadyExists';

      case 'EventBookingConfiguration.NotFound':
        return 'admin.config.notFound';

      case 'Localization.StaleVersion':
      case 'Localization.ConcurrentUpdate':
        return 'admin.content.conflict';

      case 'Localization.InvalidDetailsJson':
        return 'admin.config.invalidDetails';

      case 'Localization.IncompleteDetailsTranslation':
        return 'admin.config.incompleteDetails';

      case 'Localization.UnknownField':
      case 'Localization.InvalidValue':
      case 'Localization.InvalidPatch':
        return 'admin.config.invalidDetailsTranslation';

      default:
        return fallback;
    }
  }
}
