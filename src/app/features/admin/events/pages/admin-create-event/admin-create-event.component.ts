import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { LucideArrowLeft, LucideImage } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import { AdminCreateEventRequest } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

@Component({
  selector: 'app-admin-create-event',
  standalone: true,
  imports: [ReactiveFormsModule, LucideArrowLeft, LucideImage , AdminHelpComponent],
  templateUrl: './admin-create-event.component.html',
  styleUrl: './admin-create-event.component.css',
})
export class AdminCreateEventComponent implements OnInit {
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

  readonly isSaving = signal(false);

  readonly categories = signal<CategoryResponse[]>([]);
  readonly areas = signal<AdminAreaResponse[]>([]);
  readonly organizers = signal<AdminOrganizerResponse[]>([]);

  readonly addingNewArea = signal(false);
  readonly addingNewOrganizer = signal(false);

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
    currency: ['EGP', [Validators.required, Validators.minLength(3), Validators.maxLength(3)]],
    capacity: [1, [Validators.required, Validators.min(1)]],
    isBigEvent: [false],
    minimumAge: [null as number | null, Validators.min(0)],
    imageUrl: [''],
    detailsJson: [''],
  });

  // Admin guide content
  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Main event details',
      items: [
        {
          title: 'Title',
          description:
            'Enter the public name of the event. This is the main title users will see across the platform.',
        },
        {
          title: 'Category',
          description:
            'Choose the category that best describes the event. This helps users discover and filter events.',
        },
        {
          title: 'Organizer',
          description:
            'Select the organizer responsible for the event. If the organizer does not exist yet, you can create a new one from this page.',
        },
      ],
    },
    {
      title: 'Location',
      items: [
        {
          title: 'City',
          description: 'Select the city where the event takes place.',
        },
        {
          title: 'Area',
          description:
            'Choose a more specific area within the selected city. You can also create a new area when needed.',
        },
        {
          title: 'Address',
          description:
            'Add the event address or venue location users may need when attending the event.',
        },
      ],
    },
    {
      title: 'Pricing & capacity',
      items: [
        {
          title: 'Price',
          description: 'Set the event base price. A value of 0 can be used for a free event.',
        },
        {
          title: 'Currency',
          description: 'Select the currency used for the event price.',
        },
        {
          title: 'Capacity',
          description: 'Set the maximum number of attendees the event can accommodate.',
        },
        {
          title: 'Minimum Age',
          description:
            'Use this when the event has an age restriction. Leave it empty when there is no minimum age requirement.',
        },
      ],
    },
    {
      title: 'Additional information',
      items: [
        {
          title: 'Image',
          description: 'Add the event image shown to users across the platform.',
        },
        {
          title: 'Description',
          description: 'Provide the main public description explaining what the event is about.',
        },
        {
          title: 'Details JSON',
          description:
            'Optional structured information for extra event-specific data that does not fit the standard fields.',
        },
      ],
    },
    {
      title: 'After creating the event',
      items: [
        {
          title: 'Booking Configuration',
          description:
            'After the event is created, configure how users are allowed to book it and whether time slots are required.',
        },
        {
          title: 'Recurrence & Sessions',
          description:
            'Use recurrence for repeating schedules or create manual sessions when the event has specific dates or times.',
        },
        {
          title: 'Ticket Packages',
          description:
            'Create additional ticket options later when the event needs different package prices or capacities.',
        },
      ],
    },
  ];
  ngOnInit(): void {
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
    if (this.form.invalid || this.isSaving()) {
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
    this.prepareAreaAndCreate();
  }

  private prepareAreaAndCreate(): void {
    if (!this.addingNewArea()) {
      this.prepareOrganizerAndCreate();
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

        this.prepareOrganizerAndCreate();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to create area:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to create area.'), 'Area Error');

        this.isSaving.set(false);
      },
    });
  }

  private prepareOrganizerAndCreate(): void {
    if (!this.addingNewOrganizer()) {
      this.createEvent();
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

        this.createEvent();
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

  private createEvent(): void {
    const value = this.form.getRawValue();

    const payload: AdminCreateEventRequest = {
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

    this.adminEventsService.createEvent(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.feedback.success('Event created successfully.', 'Event Created');
        this.router.navigate(['/admin/events']);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to create event:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to create event.'), 'Create Error');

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
