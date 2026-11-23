import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { LucideArrowLeft, LucideCalendarClock, LucideSave } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import {
  AdminBookingConfigurationRequest,
  BookingModel,
  PricingType,
} from '../../models/admin-booking-configuration.model';

import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';

@Component({
  selector: 'app-admin-booking-configuration',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCalendarClock,
    LucideSave,
    AdminHelpComponent,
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

  private readonly feedback = inject(UiFeedbackService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isEditMode = signal(false);
  readonly eventId = signal<number | null>(null);

  readonly errorMessage = signal<string | null>(null);
  readonly canRetry = signal(false);
  readonly isReady = signal(false);

  readonly peopleRangeError = signal(false);

  private requestId = 0;

  // ========================================
  // BOOKING OPTIONS
  // ========================================

  readonly bookingModels: BookingModel[] = [
    'BowlingGame',
    'Card',
    'EventTicket',
    'Reservation',
    'Session',
    'TimeSlot',
    'Ticket',
  ];

  readonly pricingTypes: PricingType[] = [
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

  // ========================================
  // FORM
  // ========================================

  readonly form = this.fb.group({
    bookingModel: this.fb.control<BookingModel | ''>(''),
    pricingType: this.fb.control<PricingType | ''>(''),

    durationMinutes: this.fb.control<number | null>(null, Validators.min(1)),

    slotIntervalMinutes: this.fb.control<number | null>(null, Validators.min(1)),

    minPeople: this.fb.control<number | null>(null, Validators.min(1)),

    maxPeople: this.fb.control<number | null>(null, Validators.min(1)),

    peopleIncluded: this.fb.control<number | null>(null, Validators.min(1)),

    requiresTimeSlot: this.fb.control(false, {
      nonNullable: true,
    }),

    openingHoursJson: this.fb.control<string | null>(null),
    detailsJson: this.fb.control<string | null>(null),
  });

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Booking setup',
      items: [
        {
          title: 'Booking Model',
          description:
            'Defines the overall way users book this event. Choose the model that best matches how the event should be reserved.',
        },
        {
          title: 'Pricing Type',
          description:
            'Controls how pricing is calculated for the booking, depending on the selected booking model.',
        },
        {
          title: 'Requires Time Slot',
          description:
            'Enable this when users must choose a specific session or time slot before completing their booking.',
        },
      ],
    },
    {
      title: 'Time-slot settings',
      items: [
        {
          title: 'Duration Minutes',
          description:
            'Sets how long each booking or time slot lasts when the event uses time-based booking.',
        },
        {
          title: 'Slot Interval Minutes',
          description:
            'Controls the gap between the start time of one generated slot and the next.',
        },
        {
          title: 'Opening Hours JSON',
          description:
            'Defines when booking slots are allowed to be generated. Use supported day keys and valid time ranges, or mark a day as closed.',
        },
      ],
    },
    {
      title: 'People limits',
      items: [
        {
          title: 'Minimum People',
          description:
            'The smallest number of people allowed in a single booking when the booking model uses group limits.',
        },
        {
          title: 'Maximum People',
          description:
            'The maximum number of people allowed in one booking. It should never be lower than the minimum people value.',
        },
        {
          title: 'People Included',
          description:
            'Use this when the selected pricing setup includes a specific number of people within the base price.',
        },
      ],
    },
    {
      title: 'Additional configuration',
      items: [
        {
          title: 'Details JSON',
          description:
            'Optional structured information for booking-specific data that is not covered by the standard fields.',
        },
        {
          title: 'Create vs Update',
          description:
            'The first save creates the booking configuration. Later changes update the existing configuration for the event.',
        },
      ],
    },
    {
      title: 'How this affects other pages',
      items: [
        {
          title: 'Recurrence',
          description:
            'When time slots are required, recurrence can be used to generate future event sessions automatically.',
        },
        {
          title: 'Sessions',
          description:
            'Sessions represent the actual dates and times users may book. Manual sessions can also be created separately.',
        },
        {
          title: 'Ticket Packages',
          description:
            'Ticket packages can later be linked to specific sessions when the event offers additional ticket options.',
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
      this.isEditMode.set(false);
      this.isReady.set(false);
      this.errorMessage.set(null);
      this.canRetry.set(false);
      this.peopleRangeError.set(false);

      this.resetForm();

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.errorMessage.set('Invalid event ID.');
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
    const id = this.eventId();

    if (id === null || this.isLoading() || this.isSaving()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);
    this.isReady.set(false);
    this.isEditMode.set(false);
    this.errorMessage.set(null);
    this.canRetry.set(false);

    this.bookingConfigurationService
      .getBookingConfiguration(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (configuration) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.form.patchValue({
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
          });

          this.isEditMode.set(true);
          this.isReady.set(true);
          this.isLoading.set(false);
          this.peopleRangeError.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          // An existing event without configuration
          // is a valid Create scenario.
          if (error.status === 404 && error.error?.title === 'EventBookingConfiguration.NotFound') {
            this.resetForm();
            this.isEditMode.set(false);
            this.isReady.set(true);
            this.isLoading.set(false);
            return;
          }

          console.error('Failed to load booking configuration:', error);

          this.isLoading.set(false);
          this.isReady.set(false);

          if (error.status === 404 && error.error?.title === 'Event.NotFound') {
            this.errorMessage.set('Event not found or no longer active.');
            this.canRetry.set(false);
            return;
          }

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load booking configuration. Please try again.'),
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
    if (!this.canRetry() || this.isLoading()) {
      return;
    }

    this.loadBookingConfiguration();
  }

  // ========================================
  // SAVE CONFIGURATION
  // ========================================

  save(): void {
    const id = this.eventId();

    if (id === null || !this.isReady() || this.isLoading() || this.isSaving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();
    const { minPeople, maxPeople } = rawValue;

    this.peopleRangeError.set(minPeople !== null && maxPeople !== null && maxPeople < minPeople);

    if (this.peopleRangeError()) {
      return;
    }

    if (!this.validateJsonFields()) {
      return;
    }

    const payload: AdminBookingConfigurationRequest = {
      bookingModel: rawValue.bookingModel || null,
      pricingType: rawValue.pricingType || null,
      durationMinutes: rawValue.durationMinutes,
      slotIntervalMinutes: rawValue.slotIntervalMinutes,
      minPeople: rawValue.minPeople,
      maxPeople: rawValue.maxPeople,
      peopleIncluded: rawValue.peopleIncluded,
      requiresTimeSlot: rawValue.requiresTimeSlot,
      openingHoursJson: this.cleanText(rawValue.openingHoursJson),
      detailsJson: this.cleanText(rawValue.detailsJson),
    };

    const wasEditMode = this.isEditMode();

    const request$ = wasEditMode
      ? this.bookingConfigurationService.updateBookingConfiguration(id, payload)
      : this.bookingConfigurationService.createBookingConfiguration(id, payload);

    this.isSaving.set(true);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isEditMode.set(true);
        this.isSaving.set(false);

        this.feedback.success(
          wasEditMode
            ? 'Booking configuration updated successfully.'
            : 'Booking configuration created successfully.',
          'Success',
        );
      },

      error: (error: HttpErrorResponse) => {
        console.error('Failed to save booking configuration:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to save booking configuration.'),
          'Booking Configuration',
        );

        this.isSaving.set(false);
      },
    });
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
    });

    this.peopleRangeError.set(false);
  }

  // ========================================
  // JSON VALIDATION
  // ========================================

  private validateJsonFields(): boolean {
    const openingHours = this.cleanText(this.form.controls.openingHoursJson.value);

    const details = this.cleanText(this.form.controls.detailsJson.value);

    const openingHoursControl = this.form.controls.openingHoursJson;

    const detailsControl = this.form.controls.detailsJson;

    openingHoursControl.setErrors(null);
    detailsControl.setErrors(null);

    let isValid = true;

    if (openingHours && !this.isValidJson(openingHours)) {
      openingHoursControl.setErrors({
        invalidJson: true,
      });

      openingHoursControl.markAsTouched();
      isValid = false;
    }

    if (details && !this.isValidJson(details)) {
      detailsControl.setErrors({
        invalidJson: true,
      });

      detailsControl.markAsTouched();
      isValid = false;
    }

    return isValid;
  }

  // ========================================
  // JSON HELPERS
  // ========================================

  private isValidJson(value: string): boolean {
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
  }

  private cleanText(value: string | null): string | null {
    return value?.trim() || null;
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
}
