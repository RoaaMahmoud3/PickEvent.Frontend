import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { LucideArrowLeft, LucideImage } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import { AdminEventResponse, AdminUpdateEventRequest } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';
@Component({
  selector: 'app-admin-edit-event',
  standalone: true,
  imports: [ReactiveFormsModule, LucideArrowLeft, LucideImage, AdminHelpComponent],
  templateUrl: './admin-edit-event.component.html',
  styleUrl: './admin-edit-event.component.css',
})
export class AdminEditEventComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly adminEventsService = inject(AdminEventsService);
  private readonly adminAreasService = inject(AdminAreasService);
  private readonly adminOrganizersService = inject(AdminOrganizersService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly feedback = inject(UiFeedbackService);

  private previousAreaId: number | null = null;
  private previousOrganizerId: number | null = null;

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly event = signal<AdminEventResponse | null>(null);

  readonly categories = signal<CategoryResponse[]>([]);
  readonly areas = signal<AdminAreaResponse[]>([]);
  readonly organizers = signal<AdminOrganizerResponse[]>([]);

  readonly addingNewArea = signal(false);
  readonly addingNewOrganizer = signal(false);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;
  
  readonly cities = [
    { id: 2, name: 'Cairo' },
    { id: 1, name: 'Giza' },
  ];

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

  // Admin guide content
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

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || Number.isNaN(id)) {
      this.errorMessage.set('Invalid event id.');
      this.isLoading.set(false);
      return;
    }

    this.form.controls.cityId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cityId) => {
        this.previousAreaId = null;
        this.form.controls.areaId.setValue(null);
        this.form.controls.newAreaName.setValue('');
        this.addingNewArea.set(false);

        if (cityId) {
          this.loadAreas(cityId);
        } else {
          this.areas.set([]);
        }
      });

    this.loadCategories();
    this.loadOrganizers();
    this.loadEvent(id);
  }

  goBack(): void {
    this.router.navigate(['/admin/events']);
  }

  startAddingArea(): void {
    this.previousAreaId = this.form.controls.areaId.value;
    this.form.controls.areaId.setValue(null);
    this.form.controls.newAreaName.setValue('');
    this.addingNewArea.set(true);
  }

  cancelAddingArea(): void {
    this.form.controls.areaId.setValue(this.previousAreaId);
    this.form.controls.newAreaName.setValue('');
    this.addingNewArea.set(false);
  }

  startAddingOrganizer(): void {
    this.previousOrganizerId = this.form.controls.organizerId.value;
    this.form.controls.organizerId.setValue(null);
    this.form.controls.newOrganizerName.setValue('');
    this.addingNewOrganizer.set(true);
  }

  cancelAddingOrganizer(): void {
    this.form.controls.organizerId.setValue(this.previousOrganizerId);
    this.form.controls.newOrganizerName.setValue('');
    this.addingNewOrganizer.set(false);
  }

  onSubmit(): void {
    const event = this.event();

    if (!event || this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.form.controls.title.value?.trim()) {
      this.form.controls.title.setErrors({ required: true });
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

  private prepareAreaAndSave(eventId: number): void {
    if (!this.addingNewArea()) {
      this.prepareOrganizerAndSave(eventId);
      return;
    }

    const cityId = this.form.controls.cityId.value!;
    const name = this.form.controls.newAreaName.value!.trim();

    this.adminAreasService.createArea({ cityId, name }).subscribe({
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

  private prepareOrganizerAndSave(eventId: number): void {
    if (!this.addingNewOrganizer()) {
      this.saveEvent(eventId);
      return;
    }

    const name = this.form.controls.newOrganizerName.value!.trim();

    this.adminOrganizersService.createOrganizer({ name }).subscribe({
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

    this.adminEventsService.updateEvent(id, payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.feedback.success('Event updated successfully.', 'Event Updated');
        this.router.navigate(['/admin/events']);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to update event:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to update event.'), 'Update Error');

        this.isSaving.set(false);
      },
    });
  }

  private loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load categories:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load categories.'),
          'Categories Error',
        );
      },
    });
  }

  private loadAreas(cityId: number): void {
    this.adminAreasService.getAreas(cityId).subscribe({
      next: (areas) => this.areas.set(areas),
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load areas:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to load areas.'), 'Areas Error');
      },
    });
  }

  private loadOrganizers(): void {
    this.adminOrganizersService.getOrganizers().subscribe({
      next: (organizers) => this.organizers.set(organizers),
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load organizers:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load organizers.'),
          'Organizers Error',
        );
      },
    });
  }

  private loadEvent(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.adminEventsService.getEventById(id).subscribe({
      next: (event) => {
        this.event.set(event);
        this.previousAreaId = event.area?.id ?? null;
        this.previousOrganizerId = event.organizer?.id ?? null;

        this.form.patchValue(
          {
            title: event.title,
            description: event.description ?? '',
            organizerId: event.organizer?.id ?? null,
            categoryId: event.category.id,
            cityId: event.city.id,
            areaId: event.area?.id ?? null,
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

        this.loadAreas(event.city.id);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load event:', error);

        const message = this.getErrorMessage(error, 'Failed to load event.');

        this.errorMessage.set(message);
        this.feedback.error(message, 'Event Error');
        this.isLoading.set(false);
      },
    });
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') return error.error.detail;

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') return firstError;
    }

    if (typeof error.error?.title === 'string') return error.error.title;

    return fallback;
  }
}
