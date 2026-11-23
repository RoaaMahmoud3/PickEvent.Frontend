import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { catchError, forkJoin, of, throwError } from 'rxjs';

import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePower,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideSave,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import {
  AdminEventRecurrenceRequest,
  RecurrenceDayOfWeek,
  RecurrenceFrequency,
  RecurrenceInterval,
} from '../../models/admin-event-recurrence.model';

import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';
import { AdminEventRecurrenceService } from '../../services/admin-event-recurrence.service';

@Component({
  selector: 'app-admin-event-recurrence',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCalendarDays,
    LucidePower,
    LucideRefreshCw,
    LucideRotateCcw,
    LucideSave,
    AdminHelpComponent,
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

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(false);
  readonly isReady = signal(false);

  readonly errorMessage = signal<string | null>(null);
  readonly canRetry = signal(false);

  readonly eventId = signal<number | null>(null);

  private requestId = 0;

  // ========================================
  // RECURRENCE STATE
  // ========================================

  readonly isEditMode = signal(false);
  readonly isActive = signal(false);

  readonly isSaving = signal(false);
  readonly isChangingStatus = signal(false);
  readonly isExtending = signal(false);

  // ========================================
  // BOOKING CONFIGURATION STATE
  // ========================================

  readonly isBookingConfigurationLoading = signal(false);
  readonly requiresTimeSlot = signal(false);

  // ========================================
  // VALIDATION STATE
  // ========================================

  readonly recurrenceRuleError = signal<string | null>(null);
  readonly timeRangeError = signal<string | null>(null);

  // ========================================
  // RECURRENCE OPTIONS
  // ========================================

  readonly frequencies: RecurrenceFrequency[] = ['Daily', 'Weekly', 'Monthly'];

  readonly daysOfWeek: RecurrenceDayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];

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

  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Recurrence rule',
      items: [
        {
          title: 'Frequency',
          description: 'Choose whether the event repeats daily, weekly or monthly.',
        },
        {
          title: 'Repeat Every',
          description:
            'Controls the recurrence interval. For example, Daily with an interval of 2 means the event repeats every 2 days.',
        },
        {
          title: 'Day of Week',
          description:
            'Required for weekly recurrence. Choose which day of the week the event should repeat.',
        },
        {
          title: 'Day of Month',
          description:
            'Required for monthly recurrence. Choose the calendar day on which the event should repeat.',
        },
      ],
    },
    {
      title: 'Date & time',
      items: [
        {
          title: 'Start Date',
          description:
            'Sets the date from which the recurrence rule begins generating future sessions.',
        },
        {
          title: 'Start & End Time',
          description:
            'Use these when generated sessions should have a specific time window. If one time is entered, both start and end time must be provided.',
        },
      ],
    },
    {
      title: 'Session generation',
      items: [
        {
          title: 'Generate Months Ahead',
          description:
            'Controls how far into the future sessions should be generated from this recurrence rule.',
        },
        {
          title: 'Generated Sessions',
          description:
            'Sessions created from recurrence are managed by the recurrence rule and are read-only in the Sessions page.',
        },
        {
          title: 'Extend Sessions',
          description:
            'Generates any missing future sessions using the current recurrence settings and generation window.',
        },
      ],
    },
    {
      title: 'Recurrence status',
      items: [
        {
          title: 'Deactivate Recurrence',
          description:
            'Stops the recurrence rule from remaining active without deleting its stored configuration.',
        },
        {
          title: 'Reactivate Recurrence',
          description: 'Restores a previously deactivated recurrence rule.',
        },
        {
          title: 'Update Recurrence',
          description:
            'Changing the recurrence rule can affect future generated sessions so they remain consistent with the updated schedule.',
        },
      ],
    },
    {
      title: 'Time-slot requirement',
      items: [
        {
          title: 'Requires Time Slot',
          description:
            'Extend Sessions is available only when the event booking configuration uses time-slot sessions.',
        },
        {
          title: 'Booking Configuration',
          description:
            'If time-slot sessions are not enabled, update the event Booking Configuration before using recurrence-based session generation.',
        },
      ],
    },
  ];

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('id');
      const id = rawId ? Number(rawId) : NaN;

      ++this.requestId;

      this.eventId.set(null);
      this.isLoading.set(false);
      this.isReady.set(false);
      this.isEditMode.set(false);
      this.isActive.set(false);

      this.errorMessage.set(null);
      this.canRetry.set(false);

      this.requiresTimeSlot.set(false);
      this.isBookingConfigurationLoading.set(false);

      this.resetForm();

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.errorMessage.set('Invalid event ID.');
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
    this.errorMessage.set(null);
    this.canRetry.set(false);

    this.isBookingConfigurationLoading.set(true);

    forkJoin({
      recurrence: this.recurrenceService.getRecurrence(id).pipe(
        catchError((error: HttpErrorResponse) => {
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
          if (requestId !== this.requestId) {
            return;
          }

          this.requiresTimeSlot.set(configuration?.requiresTimeSlot ?? false);

          this.resetForm();

          if (recurrence) {
            this.isEditMode.set(true);
            this.isActive.set(recurrence.isActive);

            this.form.patchValue({
              frequency: recurrence.frequency,
              interval: recurrence.interval,
              dayOfWeek: recurrence.dayOfWeek ?? '',
              dayOfMonth: recurrence.dayOfMonth,
              startDate: recurrence.startDate,
              startTime: this.toTimeInput(recurrence.startTime),
              endTime: this.toTimeInput(recurrence.endTime),
              generateMonthsAhead: recurrence.generateMonthsAhead,
            });
          } else {
            this.isEditMode.set(false);
            this.isActive.set(false);
          }

          this.isBookingConfigurationLoading.set(false);
          this.isLoading.set(false);
          this.isReady.set(true);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load event recurrence:', error);

          this.isLoading.set(false);
          this.isBookingConfigurationLoading.set(false);
          this.isReady.set(false);

          if (error.status === 404 && error.error?.title === 'Event.NotFound') {
            this.errorMessage.set('Event not found or no longer active.');

            this.canRetry.set(false);
            return;
          }

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load recurrence information. Please try again.'),
          );

          this.canRetry.set(
            error.status === 0 ||
              error.status === 408 ||
              error.status === 429 ||
              error.status >= 500,
          );
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.loadRecurrence();
  }

  // ========================================
  // FREQUENCY CHANGE
  // ========================================

  onFrequencyChange(): void {
    const frequency = this.form.controls.frequency.value;

    this.recurrenceRuleError.set(null);

    if (frequency === 'Daily') {
      this.form.patchValue({
        dayOfWeek: '',
        dayOfMonth: null,
      });
      return;
    }

    if (frequency === 'Weekly') {
      this.form.controls.dayOfMonth.setValue(null);
      return;
    }

    this.form.controls.dayOfWeek.setValue('');
  }

  // ========================================
  // SAVE RECURRENCE
  // ========================================

  save(): void {
    const id = this.eventId();

    if (id === null || !this.isReady() || this.isLoading() || this.isBusy()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();

    this.recurrenceRuleError.set(null);
    this.timeRangeError.set(null);

    if (rawValue.frequency === 'Weekly' && !rawValue.dayOfWeek) {
      this.recurrenceRuleError.set('Please select a day of the week.');
      return;
    }

    if (rawValue.frequency === 'Monthly' && rawValue.dayOfMonth === null) {
      this.recurrenceRuleError.set('Please enter a day of the month.');
      return;
    }

    if (!!rawValue.startTime !== !!rawValue.endTime) {
      this.timeRangeError.set('Start time and end time must both be provided, or both left empty.');
      return;
    }

    if (rawValue.startTime && rawValue.endTime && rawValue.startTime === rawValue.endTime) {
      this.timeRangeError.set('Start time and end time cannot be equal.');
      return;
    }

    const payload: AdminEventRecurrenceRequest = {
      frequency: rawValue.frequency,
      interval: rawValue.interval,

      dayOfWeek: rawValue.frequency === 'Weekly' ? rawValue.dayOfWeek || null : null,

      dayOfMonth: rawValue.frequency === 'Monthly' ? rawValue.dayOfMonth : null,

      startDate: rawValue.startDate,
      startTime: this.formatTime(rawValue.startTime),
      endTime: this.formatTime(rawValue.endTime),

      generateMonthsAhead: rawValue.generateMonthsAhead,
    };

    const wasEditMode = this.isEditMode();

    const request$ = wasEditMode
      ? this.recurrenceService.updateRecurrence(id, payload)
      : this.recurrenceService.createRecurrence(id, payload);

    this.isSaving.set(true);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (recurrence) => {
        this.isEditMode.set(true);
        this.isActive.set(recurrence.isActive);
        this.isSaving.set(false);

        this.feedback.success(
          wasEditMode ? 'Recurrence updated successfully.' : 'Recurrence created successfully.',
          'Success',
        );
      },

      error: (error: HttpErrorResponse) => {
        console.error('Failed to save recurrence:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to save recurrence.'),
          'Recurrence',
        );

        this.isSaving.set(false);
      },
    });
  }

  // ========================================
  // ACTIVATE / DEACTIVATE
  // ========================================

  toggleStatus(): void {
    const id = this.eventId();

    if (id === null || !this.isReady() || !this.isEditMode() || this.isBusy()) {
      return;
    }

    const currentlyActive = this.isActive();

    const request$ = currentlyActive
      ? this.recurrenceService.deactivateRecurrence(id)
      : this.recurrenceService.reactivateRecurrence(id);

    this.isChangingStatus.set(true);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isActive.set(!currentlyActive);
        this.isChangingStatus.set(false);

        if (currentlyActive) {
          this.feedback.remove('Recurrence deactivated successfully.', 'Success');
        } else {
          this.feedback.success('Recurrence reactivated successfully.', 'Success');
        }
      },

      error: (error: HttpErrorResponse) => {
        console.error('Failed to change recurrence status:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to change recurrence status.'),
          'Recurrence',
        );

        this.isChangingStatus.set(false);
      },
    });
  }

  // ========================================
  // EXTEND SESSIONS
  // ========================================

  extendSessions(): void {
    const id = this.eventId();

    if (
      id === null ||
      !this.isReady() ||
      !this.isEditMode() ||
      !this.isActive() ||
      !this.requiresTimeSlot() ||
      this.isBookingConfigurationLoading() ||
      this.isBusy()
    ) {
      return;
    }

    this.isExtending.set(true);

    this.recurrenceService
      .extendSessions(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isExtending.set(false);

          this.feedback.success('Sessions extended successfully.', 'Success');
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to extend sessions:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to extend sessions.'),
            'Recurrence',
          );

          this.isExtending.set(false);
        },
      });
  }

  // ========================================
  // BUSY STATE
  // ========================================

  isBusy(): boolean {
    return this.isSaving() || this.isChangingStatus() || this.isExtending();
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    void this.router.navigate(['/admin/events']);
  }

  // ========================================
  // RESET FORM
  // ========================================

  private resetForm(): void {
    this.form.reset({
      frequency: 'Daily',
      interval: 1,
      dayOfWeek: '',
      dayOfMonth: null,
      startDate: '',
      startTime: null,
      endTime: null,
      generateMonthsAhead: 1,
    });

    this.recurrenceRuleError.set(null);
    this.timeRangeError.set(null);
  }

  // ========================================
  // ERROR HELPERS
  // ========================================

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') {
        return firstError;
      }
    }

    if (typeof error.error?.title === 'string') {
      return error.error.title;
    }

    return fallback;
  }

  // ========================================
  // TIME HELPERS
  // ========================================

  private formatTime(value: string | null): string | null {
    if (!value) {
      return null;
    }

    return value.length === 5 ? `${value}:00` : value;
  }

  private toTimeInput(value: string | null): string | null {
    return value?.slice(0, 5) ?? null;
  }
}
