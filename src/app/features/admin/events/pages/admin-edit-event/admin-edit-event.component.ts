import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { LucideArrowLeft, LucideImage } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import { AdminEventResponse, AdminUpdateEventRequest } from '../../models/admin-event.model';

import { AdminEventsService } from '../../services/admin-events.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-admin-edit-event',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideImage,
    AdminHelpComponent,
  ],
  templateUrl: './admin-edit-event.component.html',
  styleUrl: './admin-edit-event.component.css',
})
export class AdminEditEventComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly adminEventsService = inject(AdminEventsService);
  private readonly adminAreasService = inject(AdminAreasService);
  private readonly adminOrganizersService = inject(AdminOrganizersService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly feedback = inject(UiFeedbackService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly event = signal<AdminEventResponse | null>(null);

  readonly canRetry = signal(false);

  private eventId: number | null = null;
  private requestId = 0;
  private areaRequestId = 0;

  // ========================================
  // LOOKUP DATA
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);
  readonly areas = signal<AdminAreaResponse[]>([]);
  readonly organizers = signal<AdminOrganizerResponse[]>([]);

  readonly cities = [
    { id: 2, name: 'Cairo' },
    { id: 1, name: 'Giza' },
  ];

  // ========================================
  // AREA / ORGANIZER STATE
  // ========================================

  readonly addingNewArea = signal(false);
  readonly addingNewOrganizer = signal(false);

  private previousAreaId: number | null = null;
  private previousOrganizerId: number | null = null;

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // EVENT FORM
  // ========================================

  readonly form = this.formBuilder.group({
    title: ['', Validators.required],
    description: [''],
    organizerId: [null as number | null],
    newOrganizerName: [''],
    categoryId: [null as number | null, Validators.required],
    cityId: [null as number | null, Validators.required],
    areaId: [null as number | null],
    newAreaName: [''],
    venue: [''],
    hall: [''],
    address: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    currency: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(3)]],
    capacity: [1, [Validators.required, Validators.min(1)]],
    isBigEvent: [false],
    minimumAge: [null as number | null, Validators.min(0)],
    imageUrl: [''],
    detailsJson: [''],
  });

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Editing event details',
      items: [
        {
          title: 'Basic information',
          description:
            'Update the event title, description, category or organizer. These changes affect the main information users see about the event.',
        },
        {
          title: 'Organizer',
          description:
            'You can select another organizer or create a new organizer directly from this page when needed.',
        },
        {
          title: 'Location',
          description:
            'Update the city, area, venue, hall or address when the event location changes. Changing the city will require selecting an appropriate area again.',
        },
      ],
    },
    {
      title: 'Pricing & attendance',
      items: [
        {
          title: 'Price & Currency',
          description:
            'Update the event base price and currency. A price of 0 represents a free event.',
        },
        {
          title: 'Capacity',
          description:
            'Set the overall event capacity. Session and ticket-package capacities are managed separately in their own pages.',
        },
        {
          title: 'Minimum Age',
          description:
            'Set an age restriction when required, or leave it empty when the event has no minimum age.',
        },
        {
          title: 'Big Event',
          description:
            'Use this setting to identify events that should be treated as large or major events by the platform.',
        },
      ],
    },
    {
      title: 'Media & additional information',
      items: [
        {
          title: 'Image',
          description: 'Update the main event image displayed to users across the platform.',
        },
        {
          title: 'Details JSON',
          description:
            'Use this optional field for additional structured event information that is not covered by the standard fields.',
        },
      ],
    },
    {
      title: 'What is managed elsewhere?',
      items: [
        {
          title: 'Booking Configuration',
          description:
            'Booking model, pricing rules, people limits and time-slot requirements are managed from Booking Configuration, not from this page.',
        },
        {
          title: 'Recurrence',
          description:
            'Repeating schedules and automatic future session generation are controlled from the Recurrence page.',
        },
        {
          title: 'Sessions',
          description:
            'Manual sessions and recurrence-generated sessions are managed from the Sessions page.',
        },
        {
          title: 'Ticket Packages',
          description:
            'Package-specific pricing, capacity and session links are managed from Ticket Packages.',
        },
      ],
    },
    {
      title: 'Before saving',
      items: [
        {
          title: 'Existing bookings',
          description:
            'Be careful when changing event information after bookings have started. Session and package availability should remain consistent with the current booking setup.',
        },
        {
          title: 'Save changes',
          description:
            'Use Update Event to save the edited information. Changes to this page do not automatically replace separate recurrence, session or ticket-package settings.',
        },
      ],
    },
  ];

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.form.controls.cityId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cityId) => {
        this.previousAreaId = null;

        this.form.controls.areaId.setValue(null);
        this.form.controls.newAreaName.setValue('');
        this.addingNewArea.set(false);

        this.areas.set([]);
        ++this.areaRequestId;

        if (cityId) {
          this.loadAreas(cityId);
        }
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('id');
      const id = rawId ? Number(rawId) : NaN;

      ++this.requestId;
      ++this.areaRequestId;

      this.event.set(null);
      this.errorMessage.set(null);
      this.canRetry.set(false);
      this.isLoading.set(false);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.eventId = null;
        this.errorMessage.set('Invalid event ID.');
        return;
      }

      this.eventId = id;
      this.loadEvent();
    });
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    void this.router.navigate(['/admin/events']);
  }

  // ========================================
  // LOAD EVENT AND LOOKUPS
  // ========================================

  loadEvent(): void {
    const id = this.eventId;

    if (id === null || this.isLoading() || this.isSaving()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.canRetry.set(false);
    this.event.set(null);

    forkJoin({
      event: this.adminEventsService.getEventById(id),
      categories: this.categoriesService.getCategories(),
      organizers: this.adminOrganizersService.getOrganizers(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ event, categories, organizers }) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.categories.set(categories);
          this.organizers.set(organizers);

          this.loadInitialAreas(event, requestId);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.handleLoadError(error);
        },
      });
  }

  // ========================================
  // LOAD INITIAL AREAS
  // ========================================

  private loadInitialAreas(event: AdminEventResponse, requestId: number): void {
    const areaRequestId = ++this.areaRequestId;

    this.adminAreasService
      .getAreas(event.city.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (areas) => {
          if (requestId !== this.requestId || areaRequestId !== this.areaRequestId) {
            return;
          }

          this.areas.set(areas);
          this.populateForm(event);

          this.event.set(event);
          this.isLoading.set(false);
          this.errorMessage.set(null);
          this.canRetry.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.handleLoadError(error);
        },
      });
  }

  // ========================================
  // POPULATE FORM
  // ========================================

  private populateForm(event: AdminEventResponse): void {
    this.previousAreaId = event.area?.id ?? null;
    this.previousOrganizerId = event.organizer?.id ?? null;

    this.addingNewArea.set(false);
    this.addingNewOrganizer.set(false);

    this.form.reset(
      {
        title: event.title,
        description: event.description ?? '',
        organizerId: event.organizer?.id ?? null,
        newOrganizerName: '',
        categoryId: event.category.id,
        cityId: event.city.id,
        areaId: event.area?.id ?? null,
        newAreaName: '',
        venue: event.venue ?? '',
        hall: event.hall ?? '',
        address: event.address ?? '',
        price: event.price,
        currency: event.currency,
        capacity: event.capacity,
        isBigEvent: event.isBigEvent,
        minimumAge: event.minimumAge,
        imageUrl: event.imageUrl ?? '',
        detailsJson: event.detailsJson ?? '',
      },
      { emitEvent: false },
    );
  }

  // ========================================
  // LOAD AREAS ON CITY CHANGE
  // ========================================

  private loadAreas(cityId: number): void {
    const requestId = ++this.areaRequestId;

    this.adminAreasService
      .getAreas(cityId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (areas) => {
          if (requestId !== this.areaRequestId) {
            return;
          }

          this.areas.set(areas);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.areaRequestId) {
            return;
          }

          console.error('Failed to load areas:', error);

          this.feedback.error(this.getErrorMessage(error, 'Failed to load areas.'), 'Areas Error');
        },
      });
  }

  // ========================================
  // RETRY LOAD
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading()) {
      return;
    }

    this.loadEvent();
  }

  // ========================================
  // INITIAL LOAD ERROR
  // ========================================

  private handleLoadError(error: HttpErrorResponse): void {
    console.error('Failed to load edit event:', error);

    this.isLoading.set(false);
    this.event.set(null);

    if (error.status === 404) {
      this.errorMessage.set('Event or required data not found.');
      this.canRetry.set(false);
      return;
    }

    this.errorMessage.set(
      this.getErrorMessage(error, 'Could not load event information. Please try again.'),
    );

    this.canRetry.set(
      error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500,
    );
  }

  // ========================================
  // AREA FORM ACTIONS
  // ========================================

  startAddingArea(): void {
    if (this.isSaving()) {
      return;
    }

    this.previousAreaId = this.form.controls.areaId.value;
    this.form.controls.areaId.setValue(null);
    this.form.controls.newAreaName.setValue('');
    this.addingNewArea.set(true);
  }

  cancelAddingArea(): void {
    if (this.isSaving()) {
      return;
    }

    this.form.controls.areaId.setValue(this.previousAreaId);
    this.form.controls.newAreaName.setValue('');
    this.addingNewArea.set(false);
  }

  // ========================================
  // ORGANIZER FORM ACTIONS
  // ========================================

  startAddingOrganizer(): void {
    if (this.isSaving()) {
      return;
    }

    this.previousOrganizerId = this.form.controls.organizerId.value;
    this.form.controls.organizerId.setValue(null);
    this.form.controls.newOrganizerName.setValue('');
    this.addingNewOrganizer.set(true);
  }

  cancelAddingOrganizer(): void {
    if (this.isSaving()) {
      return;
    }

    this.form.controls.organizerId.setValue(this.previousOrganizerId);
    this.form.controls.newOrganizerName.setValue('');
    this.addingNewOrganizer.set(false);
  }

  // ========================================
  // SUBMIT FORM
  // ========================================

  onSubmit(): void {
    const event = this.event();

    if (!event || this.isLoading() || this.isSaving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.form.controls.title.value?.trim()) {
      this.form.controls.title.setErrors({
        required: true,
      });
      this.form.controls.title.markAsTouched();
      return;
    }

    if (this.addingNewArea()) {
      const cityId = this.form.controls.cityId.value;
      const name = this.form.controls.newAreaName.value?.trim();

      if (!cityId || !name) {
        this.feedback.error('Please enter an area name.', 'Area Required');
        return;
      }
    }

    if (this.addingNewOrganizer()) {
      const name = this.form.controls.newOrganizerName.value?.trim();

      if (!name) {
        this.feedback.error('Please enter an organizer name.', 'Organizer Required');
        return;
      }
    }

    this.isSaving.set(true);
    this.prepareAreaAndSave(event.id);
  }

  // ========================================
  // CREATE AREA IF NEEDED
  // ========================================

  private prepareAreaAndSave(eventId: number): void {
    if (!this.addingNewArea()) {
      this.prepareOrganizerAndSave(eventId);
      return;
    }

    const cityId = this.form.controls.cityId.value!;
    const name = this.form.controls.newAreaName.value!.trim();

    this.adminAreasService
      .createArea({ cityId, name })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (area) => {
          this.areas.update((areas) =>
            areas.some((item) => item.id === area.id)
              ? areas
              : [...areas, area].sort((a, b) => a.name.localeCompare(b.name)),
          );

          this.form.controls.areaId.setValue(area.id);
          this.form.controls.newAreaName.setValue('');

          this.previousAreaId = area.id;
          this.addingNewArea.set(false);

          this.prepareOrganizerAndSave(eventId);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to create area:', error);

          this.feedback.error(this.getErrorMessage(error, 'Failed to create area.'), 'Area Error');

          this.isSaving.set(false);
        },
      });
  }

  // ========================================
  // CREATE ORGANIZER IF NEEDED
  // ========================================

  private prepareOrganizerAndSave(eventId: number): void {
    if (!this.addingNewOrganizer()) {
      this.saveEvent(eventId);
      return;
    }

    const name = this.form.controls.newOrganizerName.value!.trim();

    this.adminOrganizersService
      .createOrganizer({ name })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (organizer) => {
          this.organizers.update((organizers) =>
            organizers.some((item) => item.id === organizer.id)
              ? organizers
              : [...organizers, organizer].sort((a, b) => a.name.localeCompare(b.name)),
          );

          this.form.controls.organizerId.setValue(organizer.id);
          this.form.controls.newOrganizerName.setValue('');

          this.previousOrganizerId = organizer.id;
          this.addingNewOrganizer.set(false);

          this.saveEvent(eventId);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to create organizer:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to create organizer.'),
            'Organizer Error',
          );

          this.isSaving.set(false);
        },
      });
  }

  // ========================================
  // UPDATE EVENT
  // ========================================

  private saveEvent(id: number): void {
    const value = this.form.getRawValue();

    const payload: AdminUpdateEventRequest = {
      organizerId: value.organizerId,
      title: value.title!.trim(),
      description: value.description?.trim() || null,
      categoryId: value.categoryId!,
      cityId: value.cityId!,
      areaId: value.areaId,
      venue: value.venue?.trim() || null,
      hall: value.hall?.trim() || null,
      address: value.address?.trim() || null,
      price: value.price!,
      currency: value.currency!.trim().toUpperCase(),
      capacity: value.capacity!,
      isBigEvent: value.isBigEvent!,
      minimumAge: value.minimumAge,
      imageUrl: value.imageUrl?.trim() || null,
      detailsJson: value.detailsJson?.trim() || null,
    };

    this.adminEventsService
      .updateEvent(id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);

          this.feedback.success('Event updated successfully.', 'Event Updated');

          void this.router.navigate(['/admin/events']);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to update event:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to update event.'),
            'Update Error',
          );

          this.isSaving.set(false);
        },
      });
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
