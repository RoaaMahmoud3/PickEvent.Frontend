import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideArrowLeft, LucideImage } from '@lucide/angular';
import { ToastrService } from '@openng/ngx-toastr';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import { AdminEventResponse, AdminUpdateEventRequest } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';

@Component({
  selector: 'app-admin-edit-event',
  standalone: true,
  imports: [ReactiveFormsModule, LucideArrowLeft, LucideImage],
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
  private readonly toastr = inject(ToastrService);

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

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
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

    if (this.addingNewArea()) {
      const cityId = this.form.controls.cityId.value;
      const name = this.form.controls.newAreaName.value?.trim();

      if (!cityId || !name) {
        this.toastr.error('Please enter an area name.', 'Area Required');
        return;
      }
    }

    if (this.addingNewOrganizer()) {
      const name = this.form.controls.newOrganizerName.value?.trim();

      if (!name) {
        this.toastr.error('Please enter an organizer name.', 'Organizer Required');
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
      error: (error) => {
        console.error('Failed to create area:', error);
        const message = error.error?.detail ?? 'Failed to create area.';
        this.toastr.error(message, 'Area Error');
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
      error: (error) => {
        console.error('Failed to create organizer:', error);
        const message = error.error?.detail ?? 'Failed to create organizer.';
        this.toastr.error(message, 'Organizer Error');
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
        this.toastr.success('Event updated successfully.', 'Event Updated');
        this.router.navigate(['/admin/events']);
      },
      error: (error) => {
        console.error('Failed to update event:', error);
        const message = error.error?.detail ?? 'Failed to update event.';
        this.toastr.error(message, 'Update Error');
        this.isSaving.set(false);
      },
    });
  }

  private loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (error) => {
        console.error('Failed to load categories:', error);
        this.toastr.error('Failed to load categories.', 'Categories Error');
      },
    });
  }

  private loadAreas(cityId: number): void {
    this.adminAreasService.getAreas(cityId).subscribe({
      next: (areas) => this.areas.set(areas),
      error: (error) => {
        console.error('Failed to load areas:', error);
        this.toastr.error('Failed to load areas.', 'Areas Error');
      },
    });
  }

  private loadOrganizers(): void {
    this.adminOrganizersService.getOrganizers().subscribe({
      next: (organizers) => this.organizers.set(organizers),
      error: (error) => {
        console.error('Failed to load organizers:', error);
        this.toastr.error('Failed to load organizers.', 'Organizers Error');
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
      error: (error) => {
        console.error('Failed to load event:', error);

        const message = error.error?.detail ?? 'Failed to load event.';

        this.errorMessage.set(message);
        this.toastr.error(message, 'Event Error');
        this.isLoading.set(false);
      },
    });
  }
}
