import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePower,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideSave,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import {
  AdminEventRecurrenceRequest,
  RecurrenceDayOfWeek,
  RecurrenceFrequency,
  RecurrenceInterval,
} from '../../models/admin-event-recurrence.model';
import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';
import { AdminEventRecurrenceService } from '../../services/admin-event-recurrence.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

@Component({
  selector: 'app-admin-event-recurrence',
  standalone: true,
  imports: [
    ReactiveFormsModule,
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
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recurrenceService = inject(AdminEventRecurrenceService);
  private readonly bookingConfigurationService = inject(AdminBookingConfigurationService);
  private readonly feedback = inject(UiFeedbackService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isEditMode = signal(false);
  readonly isActive = signal(false);
  readonly isChangingStatus = signal(false);
  readonly isExtending = signal(false);
  readonly isBookingConfigurationLoading = signal(true);
  readonly requiresTimeSlot = signal(false);

  readonly recurrenceRuleError = signal<string | null>(null);
  readonly timeRangeError = signal<string | null>(null);

  readonly eventId = signal<number | null>(null);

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

  // Admin guide content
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

  ngOnInit(): void {
    const eventId = Number(this.route.snapshot.paramMap.get('id'));

    if (!eventId || Number.isNaN(eventId)) {
      this.feedback.error('Invalid event id.', 'Recurrence');
      this.goBack();
      return;
    }

    this.eventId.set(eventId);
    this.loadBookingConfiguration(eventId);
    this.loadRecurrence(eventId);
  }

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

  save(): void {
    const eventId = this.eventId();

    if (!eventId || this.form.invalid || this.isSaving()) {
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
      ? this.recurrenceService.updateRecurrence(eventId, payload)
      : this.recurrenceService.createRecurrence(eventId, payload);

    this.isSaving.set(true);

    request$.subscribe({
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

  toggleStatus(): void {
    const eventId = this.eventId();

    if (!eventId || !this.isEditMode() || this.isChangingStatus()) {
      return;
    }

    const currentlyActive = this.isActive();

    const request$ = currentlyActive
      ? this.recurrenceService.deactivateRecurrence(eventId)
      : this.recurrenceService.reactivateRecurrence(eventId);

    this.isChangingStatus.set(true);

    request$.subscribe({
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

  extendSessions(): void {
    const eventId = this.eventId();

    if (
      !eventId ||
      !this.isEditMode() ||
      !this.isActive() ||
      !this.requiresTimeSlot() ||
      this.isExtending()
    ) {
      return;
    }

    this.isExtending.set(true);

    this.recurrenceService.extendSessions(eventId).subscribe({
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

  goBack(): void {
    this.router.navigate(['/admin/events']);
  }

  private loadBookingConfiguration(eventId: number): void {
    this.isBookingConfigurationLoading.set(true);

    this.bookingConfigurationService.getBookingConfiguration(eventId).subscribe({
      next: (configuration) => {
        this.requiresTimeSlot.set(configuration.requiresTimeSlot);

        this.isBookingConfigurationLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.requiresTimeSlot.set(false);
          this.isBookingConfigurationLoading.set(false);
          return;
        }

        console.error('Failed to load booking configuration:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load booking configuration.'),
          'Recurrence',
        );

        this.isBookingConfigurationLoading.set(false);
      },
    });
  }

  private loadRecurrence(eventId: number): void {
    this.recurrenceService.getRecurrence(eventId).subscribe({
      next: (recurrence) => {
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

        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.isLoading.set(false);
          return;
        }

        console.error('Failed to load recurrence:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load recurrence.'),
          'Recurrence',
        );

        this.isLoading.set(false);
      },
    });
  }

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

  private formatTime(value: string | null): string | null {
    return value ? `${value}:00` : null;
  }

  private toTimeInput(value: string | null): string | null {
    return value?.slice(0, 5) ?? null;
  }
}
