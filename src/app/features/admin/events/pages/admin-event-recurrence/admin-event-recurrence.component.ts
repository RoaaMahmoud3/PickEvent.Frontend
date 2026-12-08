import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';

import {
  catchError,
  distinctUntilChanged,
  finalize,
  forkJoin,
  map,
  Observable,
  of,
  throwError,
} from 'rxjs';

import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePower,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideSave,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import type {
  AdminEventRecurrenceRequest,
  AdminEventRecurrenceResponse,
  RecurrenceDayOfWeek,
  RecurrenceFrequency,
  RecurrenceInterval,
} from '../../models/admin-event-recurrence.model';

import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';
import { AdminEventRecurrenceService } from '../../services/admin-event-recurrence.service';

// ========================================
// CONSTANTS
// ========================================

const MAX_INT = 2147483647;

type RecurrenceOperation = 'save' | 'deactivate' | 'reactivate' | 'extend';

type StatusAction = 'deactivate' | 'reactivate';

@Component({
  selector: 'app-admin-event-recurrence',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    AdminHelpComponent,
    LucideArrowLeft,
    LucideCalendarDays,
    LucidePower,
    LucideRefreshCw,
    LucideRotateCcw,
    LucideSave,
  ],
  templateUrl: './admin-event-recurrence.component.html',
  styleUrl: './admin-event-recurrence.component.css',
})
export class AdminEventRecurrenceComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly recurrenceService = inject(AdminEventRecurrenceService);

  private readonly bookingConfigurationService = inject(AdminBookingConfigurationService);

  private readonly feedback = inject(UiFeedbackService);

  readonly translation = inject(TranslationService);
  readonly localeFormat = inject(LocaleFormatService);
  readonly languageService = inject(LanguageService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);

  readonly isLoading = signal(false);
  readonly isReady = signal(false);
  readonly canRetry = signal(false);

  private requestId = 0;

  private readonly savedRecurrence = signal<AdminEventRecurrenceResponse | null>(null);

  readonly isEditMode = computed(() => this.savedRecurrence() !== null);

  readonly isActive = computed(() => this.savedRecurrence()?.isActive ?? false);

  // ========================================
  // OPERATION STATE
  // ========================================

  private readonly operation = signal<RecurrenceOperation | null>(null);

  readonly isBusy = computed(() => this.operation() !== null);

  readonly isSaving = computed(() => this.operation() === 'save');

  readonly isChangingStatus = computed(
    () => this.operation() === 'deactivate' || this.operation() === 'reactivate',
  );

  readonly isExtending = computed(() => this.operation() === 'extend');

  readonly statusConfirmation = signal<StatusAction | null>(null);

  readonly reloadRequired = signal(false);

  readonly hasUnsavedChanges = signal(false);

  // ========================================
  // BOOKING CONFIGURATION
  // ========================================

  readonly hasBookingConfiguration = signal(false);

  readonly requiresTimeSlot = signal(false);

  // ========================================
  // ERROR STATE
  // ========================================

  private readonly errorKey = signal<TranslationKey | null>(null);

  private readonly operationErrorKey = signal<TranslationKey | null>(null);

  private readonly recurrenceRuleErrorKey = signal<TranslationKey | null>(null);

  private readonly timeRangeErrorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly operationErrorMessage = computed(() => {
    const key = this.operationErrorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly recurrenceRuleError = computed(() => {
    const key = this.recurrenceRuleErrorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly timeRangeError = computed(() => {
    const key = this.timeRangeErrorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // ACTION GUARDS
  // ========================================

  readonly isFormLocked = computed(
    () =>
      !this.isReady() ||
      this.isLoading() ||
      this.isBusy() ||
      this.reloadRequired() ||
      this.statusConfirmation() !== null ||
      !this.hasBookingConfiguration() ||
      (this.isEditMode() && !this.isActive()),
  );

  readonly isSaveDisabled = computed(() => this.isFormLocked());

  private readonly canManageSavedRule = computed(
    () =>
      this.isReady() &&
      !this.isLoading() &&
      !this.isBusy() &&
      !this.reloadRequired() &&
      this.isEditMode() &&
      !this.hasUnsavedChanges(),
  );

  readonly isStatusDisabled = computed(
    () =>
      !this.canManageSavedRule() ||
      this.statusConfirmation() !== null ||
      (!this.isActive() && !this.hasBookingConfiguration()),
  );

  readonly isExtendDisabled = computed(
    () =>
      !this.canManageSavedRule() ||
      this.statusConfirmation() !== null ||
      !this.isActive() ||
      !this.requiresTimeSlot(),
  );

  // ========================================
  // RECURRENCE OPTIONS
  // ========================================

  readonly frequencies: readonly RecurrenceFrequency[] = ['Daily', 'Weekly', 'Monthly'];

  readonly intervals: readonly RecurrenceInterval[] = [1, 2];

  readonly daysOfWeek: readonly RecurrenceDayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];

  frequencyLabel(frequency: RecurrenceFrequency): TranslationKey {
    return `admin.recurrence.frequency.${frequency}` as const;
  }

  intervalLabel(frequency: RecurrenceFrequency, interval: RecurrenceInterval): TranslationKey {
    return `admin.recurrence.interval.${frequency}.${interval}` as const;
  }

  weekdayLabel(day: RecurrenceDayOfWeek): TranslationKey {
    return `admin.recurrence.day.${day}` as const;
  }

  // ========================================
  // FORM
  // ========================================

  readonly form = this.fb.group({
    frequency: this.fb.control<RecurrenceFrequency>('Daily', {
      nonNullable: true,
      validators: Validators.required,
    }),

    interval: this.fb.control<RecurrenceInterval>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(2)],
    }),

    dayOfWeek: this.fb.control<RecurrenceDayOfWeek | ''>(''),

    dayOfMonth: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(31)]),

    startDate: this.fb.control('', {
      nonNullable: true,
      validators: Validators.required,
    }),

    startTime: this.fb.control<string | null>(null),

    endTime: this.fb.control<string | null>(null),

    generateMonthsAhead: this.fb.control(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => {
    const t = (key: TranslationKey) => this.translation.t(key);

    return [
      {
        title: t('admin.recurrence.rule'),
        items: [
          {
            title: t('admin.recurrence.frequency'),
            description: t('admin.recurrence.guide.frequency'),
          },
          {
            title: t('admin.recurrence.repeatEvery'),
            description: t('admin.recurrence.guide.interval'),
          },
          {
            title: t('admin.recurrence.dayOfWeek'),
            description: t('admin.recurrence.guide.weekday'),
          },
          {
            title: t('admin.recurrence.dayOfMonth'),
            description: t('admin.recurrence.guide.monthDay'),
          },
        ],
      },
      {
        title: t('admin.recurrence.dateTime'),
        items: [
          {
            title: t('admin.recurrence.startDate'),
            description: t('admin.recurrence.guide.startDate'),
          },
          {
            title: `${t('admin.recurrence.startTime')} / ` + t('admin.recurrence.endTime'),
            description: t('admin.recurrence.guide.time'),
          },
        ],
      },
      {
        title: t('admin.recurrence.generation'),
        items: [
          {
            title: t('admin.recurrence.monthsAhead'),
            description: t('admin.recurrence.guide.months'),
          },
          {
            title: t('admin.recurrence.generatedSessions'),
            description: t('admin.recurrence.guide.generated'),
          },
          {
            title: t('admin.recurrence.extend'),
            description: t('admin.recurrence.guide.extend'),
          },
        ],
      },
      {
        title: t('admin.recurrence.status'),
        items: [
          {
            title: t('admin.recurrence.deactivate'),
            description: t('admin.recurrence.guide.deactivate'),
          },
          {
            title: t('admin.recurrence.reactivate'),
            description: t('admin.recurrence.guide.reactivate'),
          },
          {
            title: t('admin.recurrence.update'),
            description: t('admin.recurrence.guide.update'),
          },
        ],
      },
      {
        title: t('admin.config.title'),
        items: [
          {
            title: t('admin.config.requiresTimeSlot'),
            description: t('admin.recurrence.guide.configuration'),
          },
        ],
      },
    ];
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.form.controls.frequency.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.onFrequencyChange();
      });

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.hasUnsavedChanges.set(this.form.dirty);

      this.recurrenceRuleErrorKey.set(null);
      this.timeRangeErrorKey.set(null);

      if (!this.reloadRequired()) {
        this.operationErrorKey.set(null);
      }
    });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rawId) => {
        const id = rawId ? Number(rawId) : NaN;

        // Invalidate callbacks from the previous event.
        ++this.requestId;

        this.eventId.set(null);

        this.isLoading.set(false);
        this.isReady.set(false);
        this.canRetry.set(false);

        this.operation.set(null);
        this.statusConfirmation.set(null);
        this.reloadRequired.set(false);

        this.errorKey.set(null);
        this.operationErrorKey.set(null);

        this.savedRecurrence.set(null);

        this.hasBookingConfiguration.set(false);
        this.requiresTimeSlot.set(false);

        this.resetForm();

        if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_INT) {
          this.errorKey.set('admin.recurrence.invalidId');

          return;
        }

        this.eventId.set(id);

        this.loadRecurrence();
      });
  }

  // ========================================
  // LOAD RECURRENCE AND CONFIGURATION
  // ========================================

  loadRecurrence(): void {
    const id = this.eventId();

    if (id === null || this.isLoading() || this.isBusy()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);
    this.isReady.set(false);
    this.canRetry.set(false);

    this.errorKey.set(null);
    this.operationErrorKey.set(null);

    this.statusConfirmation.set(null);

    forkJoin({
      recurrence: this.recurrenceService.getRecurrence(id).pipe(
        catchError((error: HttpErrorResponse) => {
          // Only the missing-rule response
          // represents a valid create scenario.
          if (error.status === 404 && error.error?.title === 'EventRecurrence.NotFound') {
            return of(null);
          }

          return throwError(() => error);
        }),
      ),

      configuration: this.bookingConfigurationService.getBookingConfiguration(id).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 404 && error.error?.title === 'EventBookingConfiguration.NotFound') {
            return of(null);
          }

          return throwError(() => error);
        }),
      ),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ recurrence, configuration }) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          this.savedRecurrence.set(recurrence);

          this.hasBookingConfiguration.set(configuration !== null);

          this.requiresTimeSlot.set(configuration?.requiresTimeSlot ?? false);

          if (recurrence) {
            this.populateForm(recurrence);
          } else {
            this.resetForm();
          }

          this.reloadRequired.set(false);

          this.isLoading.set(false);
          this.isReady.set(true);
        },

        error: (error: unknown) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          console.error('Failed to load event recurrence:', error);

          this.isLoading.set(false);
          this.isReady.set(false);

          this.errorKey.set(this.resolveErrorKey(error, 'admin.recurrence.loadError'));

          this.canRetry.set(
            !(error instanceof HttpErrorResponse) ||
              error.status === 0 ||
              error.status === 408 ||
              error.status === 429 ||
              error.status >= 500,
          );
        },
      });
  }

  private isCurrentRequest(requestId: number, eventId: number): boolean {
    return requestId === this.requestId && eventId === this.eventId();
  }

  // ========================================
  // FORM POPULATION
  // ========================================

  private populateForm(recurrence: AdminEventRecurrenceResponse): void {
    this.form.reset(
      {
        frequency: recurrence.frequency,
        interval: recurrence.interval,

        dayOfWeek: recurrence.dayOfWeek ?? '',
        dayOfMonth: recurrence.dayOfMonth,

        startDate: recurrence.startDate,

        startTime: this.toTimeInput(recurrence.startTime),

        endTime: this.toTimeInput(recurrence.endTime),

        generateMonthsAhead: recurrence.generateMonthsAhead,
      },
      {
        emitEvent: false,
      },
    );

    this.clearDraftState();
  }

  private resetForm(): void {
    this.form.reset(
      {
        frequency: 'Daily',
        interval: 1,

        dayOfWeek: '',
        dayOfMonth: null,

        startDate: '',
        startTime: null,
        endTime: null,

        generateMonthsAhead: 1,
      },
      {
        emitEvent: false,
      },
    );

    this.clearDraftState();
  }

  private clearDraftState(): void {
    this.form.markAsPristine();
    this.form.markAsUntouched();

    this.hasUnsavedChanges.set(false);

    this.recurrenceRuleErrorKey.set(null);
    this.timeRangeErrorKey.set(null);
    this.operationErrorKey.set(null);
  }

  // ========================================
  // FREQUENCY CHANGE
  // ========================================

  private onFrequencyChange(): void {
    const frequency = this.form.controls.frequency.value;

    if (frequency === 'Daily') {
      this.form.patchValue(
        {
          dayOfWeek: '',
          dayOfMonth: null,
        },
        {
          emitEvent: false,
        },
      );

      return;
    }

    if (frequency === 'Weekly') {
      this.form.controls.dayOfMonth.setValue(null, {
        emitEvent: false,
      });

      return;
    }

    this.form.controls.dayOfWeek.setValue('', {
      emitEvent: false,
    });
  }

  // ========================================
  // RETRY AND RELOAD
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.loadRecurrence();
  }

  reloadLatestSchedule(): void {
    if (!this.reloadRequired() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.loadRecurrence();
  }

  discardChanges(): void {
    const recurrence = this.savedRecurrence();

    if (
      !recurrence ||
      this.isBusy() ||
      this.isLoading() ||
      this.reloadRequired() ||
      this.statusConfirmation() !== null
    ) {
      return;
    }

    this.populateForm(recurrence);
  }

  // ========================================
  // DATE VALIDATION
  // ========================================

  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) {
      return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  // ========================================
  // TIME HELPERS
  // ========================================

  private toTimeInput(value: string | null): string | null {
    // Preserve seconds in the native time input.
    // Fractional seconds remain stored in the original response.
    return value?.slice(0, 8) ?? null;
  }

  private normalizeTime(value: string | null): string | null {
    if (!value) {
      return null;
    }

    return value.length === 5 ? `${value}:00` : value;
  }

  private isValidTime(value: string): boolean {
    return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,7})?)?$/.test(value);
  }

  private timeComparisonKey(value: string): string {
    const normalized = this.normalizeTime(value) ?? '';

    const [clock, fraction = ''] = normalized.split('.');

    return `${clock}.${fraction.padEnd(7, '0')}`;
  }

  private preserveTime(value: string | null, previous: string | null): string | null {
    const normalized = this.normalizeTime(value);

    if (!normalized) {
      return null;
    }

    const previousInput = this.normalizeTime(this.toTimeInput(previous));

    // Do not lose stored fractional seconds
    // when an existing time was not changed.
    if (previous && previousInput === normalized) {
      return previous;
    }

    return normalized;
  }

  formatLocalTime(value: string | null): string {
    if (!value || !this.isValidTime(value)) {
      return '';
    }

    const normalized = this.normalizeTime(value) ?? '';

    const [hours, minutes, seconds] = normalized.slice(0, 8).split(':').map(Number);

    // A recurrence time is a Cairo wall-clock value,
    // not a UTC timestamp. UTC is used only as a
    // neutral formatting reference to avoid shifting it.
    const reference = Date.UTC(2000, 0, 1, hours, minutes, seconds || 0);

    return new Intl.DateTimeFormat(this.languageService.locale(), {
      timeZone: 'UTC',
      hour: 'numeric',
      minute: '2-digit',
      ...(seconds ? { second: '2-digit' as const } : {}),
      hour12: true,
    }).format(reference);
  }

  formatStartDate(value: string): string {
    if (!this.isValidDate(value)) {
      return '';
    }

    return this.localeFormat.formatDateKey(value);
  }

  // ========================================
  // SAVE RECURRENCE
  // ========================================

  save(): void {
    const id = this.eventId();

    if (id === null || this.isSaveDisabled()) {
      return;
    }

    this.form.markAllAsTouched();

    this.recurrenceRuleErrorKey.set(null);
    this.timeRangeErrorKey.set(null);
    this.operationErrorKey.set(null);

    const value = this.form.getRawValue();

    // ========================================
    // RECURRENCE RULE VALIDATION
    // ========================================

    if (!this.frequencies.includes(value.frequency) || !this.intervals.includes(value.interval)) {
      this.recurrenceRuleErrorKey.set('admin.recurrence.invalidRule');

      return;
    }

    if (
      value.frequency === 'Weekly' &&
      (!value.dayOfWeek || !this.daysOfWeek.includes(value.dayOfWeek))
    ) {
      this.recurrenceRuleErrorKey.set('admin.recurrence.dayRequired');

      return;
    }

    if (
      value.frequency === 'Monthly' &&
      (value.dayOfMonth === null ||
        !Number.isSafeInteger(value.dayOfMonth) ||
        value.dayOfMonth < 1 ||
        value.dayOfMonth > 31)
    ) {
      this.recurrenceRuleErrorKey.set('admin.recurrence.monthDayRequired');

      return;
    }

    // ========================================
    // DATE AND GENERATION WINDOW
    // ========================================

    if (!this.isValidDate(value.startDate)) {
      this.operationErrorKey.set('admin.recurrence.invalidDate');

      return;
    }

    if (
      !Number.isSafeInteger(value.generateMonthsAhead) ||
      value.generateMonthsAhead <= 0 ||
      value.generateMonthsAhead > MAX_INT
    ) {
      this.operationErrorKey.set('admin.recurrence.invalidMonths');

      return;
    }

    // ========================================
    // TIME VALIDATION
    // ========================================

    if (!!value.startTime !== !!value.endTime) {
      this.timeRangeErrorKey.set('admin.recurrence.timePair');

      return;
    }

    if (
      (value.startTime && !this.isValidTime(value.startTime)) ||
      (value.endTime && !this.isValidTime(value.endTime))
    ) {
      this.timeRangeErrorKey.set('admin.recurrence.invalidTime');

      return;
    }

    const previous = this.savedRecurrence();

    const startTime = this.preserveTime(value.startTime, previous?.startTime ?? null);

    const endTime = this.preserveTime(value.endTime, previous?.endTime ?? null);

    if (
      startTime &&
      endTime &&
      this.timeComparisonKey(startTime) === this.timeComparisonKey(endTime)
    ) {
      this.timeRangeErrorKey.set('admin.recurrence.equalTime');

      return;
    }

    if (this.form.invalid) {
      this.feedback.warning(this.translation.t('admin.recurrence.invalidFields'));

      return;
    }

    // ========================================
    // REQUEST PAYLOAD
    // ========================================

    const payload: AdminEventRecurrenceRequest = {
      frequency: value.frequency,

      interval: value.interval,

      dayOfWeek: value.frequency === 'Weekly' ? value.dayOfWeek || null : null,

      dayOfMonth: value.frequency === 'Monthly' ? value.dayOfMonth : null,

      // DateOnly and TimeOnly must be submitted
      // without timezone conversions.
      startDate: value.startDate,

      startTime,

      endTime,

      generateMonthsAhead: value.generateMonthsAhead,
    };

    const wasEditMode = this.isEditMode();

    const request$ = wasEditMode
      ? this.recurrenceService.updateRecurrence(id, payload)
      : this.recurrenceService.createRecurrence(id, payload);

    this.runOperation(
      'save',
      request$,

      wasEditMode ? 'admin.recurrence.updated' : 'admin.recurrence.created',

      'admin.recurrence.saveError',
    );
  }

  // ========================================
  // STATUS CONFIRMATION
  // ========================================

  toggleStatus(): void {
    if (this.isStatusDisabled()) {
      return;
    }

    this.statusConfirmation.set(this.isActive() ? 'deactivate' : 'reactivate');
  }

  cancelStatusChange(): void {
    if (this.isBusy()) {
      return;
    }

    this.statusConfirmation.set(null);
  }

  confirmStatusChange(): void {
    const id = this.eventId();

    const action = this.statusConfirmation();

    if (id === null || action === null || !this.canManageSavedRule()) {
      return;
    }

    if (action === 'reactivate' && !this.hasBookingConfiguration()) {
      return;
    }

    const expectedAction = this.isActive() ? 'deactivate' : 'reactivate';

    if (action !== expectedAction) {
      this.statusConfirmation.set(null);

      this.reloadRequired.set(true);

      this.operationErrorKey.set('admin.recurrence.statusConflict');

      return;
    }

    this.statusConfirmation.set(null);

    const request$ =
      action === 'deactivate'
        ? this.recurrenceService.deactivateRecurrence(id)
        : this.recurrenceService.reactivateRecurrence(id);

    this.runOperation(
      action,
      request$,

      action === 'deactivate' ? 'admin.recurrence.deactivated' : 'admin.recurrence.reactivated',

      'admin.recurrence.statusError',
    );
  }

  // ========================================
  // EXTEND SESSIONS
  // ========================================

  extendSessions(): void {
    const id = this.eventId();

    if (id === null || this.isExtendDisabled()) {
      return;
    }

    this.runOperation(
      'extend',

      this.recurrenceService.extendSessions(id),

      'admin.recurrence.extended',

      'admin.recurrence.extendError',
    );
  }

  // ========================================
  // SHARED OPERATION HANDLER
  // ========================================

  private runOperation(
    operation: RecurrenceOperation,

    request$: Observable<unknown>,

    successKey: TranslationKey,

    fallbackError: TranslationKey,
  ): void {
    const id = this.eventId();

    if (id === null || this.isBusy() || this.isLoading() || this.reloadRequired()) {
      return;
    }

    const requestId = this.requestId;

    this.operation.set(operation);

    this.operationErrorKey.set(null);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.isCurrentRequest(requestId, id)) {
            this.operation.set(null);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          this.operation.set(null);

          if (operation === 'deactivate') {
            this.feedback.remove(this.translation.t(successKey));
          } else {
            this.feedback.success(this.translation.t(successKey));
          }

          // Refresh the authoritative saved rule
          // and booking configuration after success.
          this.loadRecurrence();
        },

        error: (error: unknown) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          this.handleOperationError(error, fallbackError);
        },
      });
  }

  // ========================================
  // OPERATION ERROR HANDLING
  // ========================================

  private handleOperationError(error: unknown, fallback: TranslationKey): void {
    console.error('Recurrence operation failed:', error);

    const uncertain =
      !(error instanceof HttpErrorResponse) ||
      error.status === 0 ||
      error.status === 408 ||
      error.status >= 500 ||
      (error.status >= 200 && error.status < 300);

    if (uncertain) {
      // The operation may have been committed.
      // Do not automatically repeat a write.
      this.reloadRequired.set(true);

      this.operationErrorKey.set('admin.recurrence.uncertain');

      this.feedback.warning(this.translation.t('admin.recurrence.uncertain'));

      return;
    }

    const code = error.error?.title;

    if (
      error.status === 404 ||
      (error.status === 409 && code !== 'EventRecurrence.ManualSessionsExist') ||
      code === 'EventRecurrence.MissingBookingConfiguration'
    ) {
      this.reloadRequired.set(true);
    }

    const key = this.resolveErrorKey(error, fallback);

    this.operationErrorKey.set(key);

    this.feedback.error(this.translation.t(key));
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    if (this.isBusy()) {
      return;
    }

    void this.router.navigate(['/admin/events']);
  }

  openBookingConfiguration(): void {
    const id = this.eventId();

    if (id === null || this.isBusy() || this.hasUnsavedChanges()) {
      return;
    }

    void this.router.navigate(['/admin/events', id, 'booking-configuration']);
  }

  // ========================================
  // LOCALIZED API ERRORS
  // ========================================

  private resolveErrorKey(error: unknown, fallback: TranslationKey): TranslationKey {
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
        return 'admin.recurrence.eventNotFound';

      case 'EventRecurrence.NotFound':
        return 'admin.recurrence.notFound';

      case 'EventRecurrence.AlreadyExists':
        return 'admin.recurrence.alreadyExists';

      case 'EventRecurrence.ManualSessionsExist':
        return 'admin.recurrence.manualSessions';

      case 'EventRecurrence.Inactive':
      case 'EventRecurrence.AlreadyActive':
      case 'EventRecurrence.AlreadyInactive':
        return 'admin.recurrence.statusConflict';

      case 'EventRecurrence.MissingBookingConfiguration':
        return 'admin.recurrence.noConfiguration';

      case 'EventRecurrence.GenerationFailed':
        return 'admin.recurrence.generationFailed';

      default:
        return fallback;
    }
  }
}
