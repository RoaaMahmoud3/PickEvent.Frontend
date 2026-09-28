import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { LucideArrowLeft, LucideCalendarClock, LucideSave } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import {
  AdminBookingConfigurationRequest,
  BookingModel,
  PricingType,
} from '../../models/admin-booking-configuration.model';
import { AdminBookingConfigurationService } from '../../services/admin-booking-configuration.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

@Component({
  selector: 'app-admin-booking-configuration',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LucideArrowLeft,
    LucideCalendarClock,
    LucideSave,
    AdminHelpComponent,
  ],
  templateUrl: './admin-booking-configuration.component.html',
  styleUrl: './admin-booking-configuration.component.css',
})
export class AdminBookingConfigurationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bookingConfigurationService = inject(AdminBookingConfigurationService);
  private readonly feedback = inject(UiFeedbackService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isEditMode = signal(false);
  readonly eventId = signal<number | null>(null);
  readonly peopleRangeError = signal(false);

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

  readonly form = this.fb.group({
    bookingModel: this.fb.control<BookingModel | ''>(''),
    pricingType: this.fb.control<PricingType | ''>(''),
    durationMinutes: this.fb.control<number | null>(null, Validators.min(1)),
    slotIntervalMinutes: this.fb.control<number | null>(null, Validators.min(1)),
    minPeople: this.fb.control<number | null>(null, Validators.min(1)),
    maxPeople: this.fb.control<number | null>(null, Validators.min(1)),
    peopleIncluded: this.fb.control<number | null>(null, Validators.min(1)),
    requiresTimeSlot: this.fb.control(false, { nonNullable: true }),
    openingHoursJson: this.fb.control<string | null>(null),
    detailsJson: this.fb.control<string | null>(null),
  });

  // Admin guide content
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

  ngOnInit(): void {
    const eventId = Number(this.route.snapshot.paramMap.get('id'));

    if (!eventId || Number.isNaN(eventId)) {
      this.feedback.error('Invalid event id.', 'Booking Configuration');
      this.goBack();
      return;
    }

    this.eventId.set(eventId);
    this.loadBookingConfiguration(eventId);
  }

  save(): void {
    const eventId = this.eventId();

    if (!eventId || this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();
    const { minPeople, maxPeople } = rawValue;

    this.peopleRangeError.set(minPeople !== null && maxPeople !== null && maxPeople < minPeople);

    if (this.peopleRangeError()) return;

    if (!this.validateJsonFields()) return;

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
      ? this.bookingConfigurationService.updateBookingConfiguration(eventId, payload)
      : this.bookingConfigurationService.createBookingConfiguration(eventId, payload);

    this.isSaving.set(true);

    request$.subscribe({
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

  goBack(): void {
    this.router.navigate(['/admin/events']);
  }

  private loadBookingConfiguration(eventId: number): void {
    this.bookingConfigurationService.getBookingConfiguration(eventId).subscribe({
      next: (configuration) => {
        this.isEditMode.set(true);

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

        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.isLoading.set(false);
          return;
        }

        console.error('Failed to load booking configuration:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load booking configuration.'),
          'Booking Configuration',
        );

        this.isLoading.set(false);
      },
    });
  }

  private validateJsonFields(): boolean {
    const openingHours = this.cleanText(this.form.controls.openingHoursJson.value);

    const details = this.cleanText(this.form.controls.detailsJson.value);

    this.form.controls.openingHoursJson.setErrors(null);
    this.form.controls.detailsJson.setErrors(null);

    if (openingHours && !this.isValidJson(openingHours)) {
      this.form.controls.openingHoursJson.setErrors({ invalidJson: true });
      this.form.controls.openingHoursJson.markAsTouched();
      return false;
    }

    if (details && !this.isValidJson(details)) {
      this.form.controls.detailsJson.setErrors({ invalidJson: true });
      this.form.controls.detailsJson.markAsTouched();
      return false;
    }

    return true;
  }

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

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') return firstError;
    }

    if (typeof error.error?.title === 'string') {
      return error.error.title;
    }

    return fallback;
  }
}
