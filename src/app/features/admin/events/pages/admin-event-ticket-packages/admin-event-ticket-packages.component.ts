import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LucideArchive,
  LucideArrowLeft,
  LucideImage,
  LucidePencil,
  LucidePlus,
  LucideSave,
  LucideTicket,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { AdminEventSessionResponse } from '../../models/admin-event-session.model';
import {
  AdminEventTicketPackageRequest,
  AdminEventTicketPackageResponse,
} from '../../models/admin-event-ticket-package.model';
import { AdminEventSessionService } from '../../services/admin-event-session.service';
import { AdminEventTicketPackageService } from '../../services/admin-event-ticket-package.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-admin-event-ticket-packages',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    LucideArchive,
    LucideArrowLeft,
    LucideImage,
    LucidePencil,
    LucidePlus,
    LucideSave,
    LucideTicket,
    LucideX,
    AdminHelpComponent,
  ],
  templateUrl: './admin-event-ticket-packages.component.html',
  styleUrl: './admin-event-ticket-packages.component.css',
})
export class AdminEventTicketPackagesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ticketPackageService = inject(AdminEventTicketPackageService);
  private readonly sessionService = inject(AdminEventSessionService);
  private readonly feedback = inject(UiFeedbackService);

  readonly eventId = signal<number | null>(null);
  readonly packages = signal<AdminEventTicketPackageResponse[]>([]);

  readonly sessions = signal<AdminEventSessionResponse[]>([]);
  readonly managingPackage = signal<AdminEventTicketPackageResponse | null>(null);
  readonly linkedSessionIds = signal<number[]>([]);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isArchiving = signal<number | null>(null);
  readonly isLoadingSessions = signal(false);
  readonly isChangingSessionLink = signal<number | null>(null);

  readonly isFormOpen = signal(false);
  readonly editingPackageId = signal<number | null>(null);
  readonly packageToArchive = signal<AdminEventTicketPackageResponse | null>(null);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  readonly form = this.fb.group({
    name: this.fb.control('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    description: this.fb.control<string | null>(null, Validators.maxLength(500)),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    capacity: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    detailsJson: this.fb.control<string | null>(null),
    imageUrl: this.fb.control<string | null>(null, Validators.maxLength(500)),
  });

  // Admin guide content
  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Package basics',
      items: [
        {
          title: 'Package Name',
          description:
            'Enter a clear name for the ticket package so users can easily identify the option.',
        },
        {
          title: 'Description',
          description:
            'Explain what is included in the package, such as access level, seating or additional benefits.',
        },
        {
          title: 'Image',
          description: 'Optional image used to visually represent the package to users.',
        },
      ],
    },
    {
      title: 'Pricing & availability',
      items: [
        {
          title: 'Price',
          description:
            'Sets the price for this specific ticket package. A value of 0 can be used for a free package.',
        },
        {
          title: 'Capacity',
          description:
            'Defines the maximum number of tickets available for this package. It cannot be reduced below the number of tickets already booked.',
        },
        {
          title: 'Available Tickets',
          description:
            'Shows the number of package tickets still available after existing bookings.',
        },
      ],
    },
    {
      title: 'Session links',
      items: [
        {
          title: 'Manage Sessions',
          description: 'Choose which active event sessions this package should be available for.',
        },
        {
          title: 'Link Session',
          description:
            'Links the package to a session so the package can be associated with that session during booking.',
        },
        {
          title: 'Unlink Session',
          description:
            'Removes the relationship between the package and the session. It does not delete either the package or the session.',
        },
        {
          title: 'Multiple Sessions',
          description:
            'A ticket package can be linked to more than one active session when the same option should be available across several dates or times.',
        },
      ],
    },
    {
      title: 'Additional information',
      items: [
        {
          title: 'Details JSON',
          description:
            'Optional structured information for package-specific data that is not covered by the standard fields.',
        },
      ],
    },
    {
      title: 'Managing packages',
      items: [
        {
          title: 'Edit Package',
          description:
            'Update the package name, description, price, capacity or additional details.',
        },
        {
          title: 'Archive Package',
          description:
            'Archiving removes the package from the active package list without permanently deleting its stored record.',
        },
        {
          title: 'Sessions are separate',
          description:
            'Archiving or editing a ticket package does not delete the event sessions linked to it.',
        },
      ],
    },
  ];

  ngOnInit(): void {
    const eventId = Number(this.route.snapshot.paramMap.get('id'));

    if (!eventId || Number.isNaN(eventId)) {
      this.feedback.error('Invalid event id.', 'Ticket Packages');
      this.goBack();
      return;
    }

    this.eventId.set(eventId);
    this.loadPackages();
  }

  openCreateForm(): void {
    if (this.isSaving()) return;

    this.editingPackageId.set(null);

    this.form.reset({
      name: '',
      description: null,
      price: null,
      capacity: null,
      detailsJson: null,
      imageUrl: null,
    });

    this.isFormOpen.set(true);
  }

  editPackage(ticketPackage: AdminEventTicketPackageResponse): void {
    if (this.isSaving()) return;

    this.editingPackageId.set(ticketPackage.id);

    this.form.patchValue({
      name: ticketPackage.name,
      description: ticketPackage.description,
      price: ticketPackage.price,
      capacity: ticketPackage.capacity,
      detailsJson: ticketPackage.detailsJson,
      imageUrl: ticketPackage.imageUrl,
    });

    this.isFormOpen.set(true);
  }

  closeForm(): void {
    if (this.isSaving()) return;

    this.isFormOpen.set(false);
    this.editingPackageId.set(null);
  }

  save(): void {
    const eventId = this.eventId();

    if (!eventId || this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();
    const name = rawValue.name.trim();

    if (!name) {
      this.form.controls.name.setErrors({
        required: true,
      });

      this.form.controls.name.markAsTouched();
      return;
    }

    const detailsJson = this.cleanText(rawValue.detailsJson);

    this.form.controls.detailsJson.setErrors(null);

    if (detailsJson && !this.isValidJson(detailsJson)) {
      this.form.controls.detailsJson.setErrors({
        invalidJson: true,
      });

      this.form.controls.detailsJson.markAsTouched();
      return;
    }

    if (rawValue.price === null || rawValue.capacity === null) {
      return;
    }

    const payload: AdminEventTicketPackageRequest = {
      name,
      description: this.cleanText(rawValue.description),
      price: rawValue.price,
      capacity: rawValue.capacity,
      detailsJson,
      imageUrl: this.cleanText(rawValue.imageUrl),
    };

    const packageId = this.editingPackageId();

    const request$ = packageId
      ? this.ticketPackageService.updatePackage(packageId, payload)
      : this.ticketPackageService.createPackage(eventId, payload);

    this.isSaving.set(true);

    request$.subscribe({
      next: () => {
        this.feedback.success(
          packageId
            ? 'Ticket package updated successfully.'
            : 'Ticket package created successfully.',
          'Success',
        );

        this.isSaving.set(false);
        this.closeForm();
        this.loadPackages(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to save ticket package:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to save ticket package.'),
          'Ticket Packages',
        );

        this.isSaving.set(false);
      },
    });
  }

  openSessionManager(ticketPackage: AdminEventTicketPackageResponse): void {
    const eventId = this.eventId();

    if (!eventId || this.isChangingSessionLink() !== null) {
      return;
    }

    this.managingPackage.set(ticketPackage);
    this.sessions.set([]);
    this.linkedSessionIds.set([]);
    this.isLoadingSessions.set(true);

    this.sessionService.getSessions(eventId).subscribe({
      next: (sessions) => {
        this.sessions.set(sessions);

        this.ticketPackageService.getLinkedSessions(ticketPackage.id).subscribe({
          next: (sessionIds) => {
            this.linkedSessionIds.set(sessionIds);

            this.isLoadingSessions.set(false);
          },
          error: (error: HttpErrorResponse) => {
            console.error('Failed to load linked sessions:', error);

            this.feedback.error(
              this.getErrorMessage(error, 'Failed to load linked sessions.'),
              'Ticket Packages',
            );

            this.isLoadingSessions.set(false);
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load event sessions:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load event sessions.'),
          'Ticket Packages',
        );

        this.isLoadingSessions.set(false);
      },
    });
  }

  closeSessionManager(): void {
    if (this.isChangingSessionLink() !== null) {
      return;
    }

    this.managingPackage.set(null);
    this.sessions.set([]);
    this.linkedSessionIds.set([]);
  }

  isSessionLinked(sessionId: number): boolean {
    return this.linkedSessionIds().includes(sessionId);
  }

  toggleSessionLink(sessionId: number): void {
    const ticketPackage = this.managingPackage();

    if (!ticketPackage || this.isChangingSessionLink() !== null) {
      return;
    }

    const linked = this.isSessionLinked(sessionId);

    this.isChangingSessionLink.set(sessionId);

    const request$ = linked
      ? this.ticketPackageService.unlinkSession(ticketPackage.id, sessionId)
      : this.ticketPackageService.linkSession(ticketPackage.id, sessionId);

    request$.subscribe({
      next: () => {
        this.linkedSessionIds.update((current) =>
          linked ? current.filter((id) => id !== sessionId) : [...current, sessionId],
        );

        if (linked) {
  this.feedback.remove('Session unlinked successfully.', 'Success');
} else {
  this.feedback.success('Session linked successfully.', 'Success');
}

        this.isChangingSessionLink.set(null);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to change session link:', error);

        this.feedback.error(
          this.getErrorMessage(
            error,
            linked ? 'Failed to unlink session.' : 'Failed to link session.',
          ),
          'Ticket Packages',
        );

        this.isChangingSessionLink.set(null);
      },
    });
  }

  openArchiveModal(ticketPackage: AdminEventTicketPackageResponse): void {
    if (this.isArchiving() !== null) {
      return;
    }

    this.packageToArchive.set(ticketPackage);
  }

  closeArchiveModal(): void {
    if (this.isArchiving() !== null) {
      return;
    }

    this.packageToArchive.set(null);
  }

  confirmArchive(): void {
    const ticketPackage = this.packageToArchive();

    if (!ticketPackage || this.isArchiving() !== null) {
      return;
    }

    this.isArchiving.set(ticketPackage.id);

    this.ticketPackageService.archivePackage(ticketPackage.id).subscribe({
      next: () => {
        this.feedback.remove('Ticket package archived successfully.', 'Success');

        this.isArchiving.set(null);
        this.packageToArchive.set(null);
        this.loadPackages(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to archive ticket package:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to archive ticket package.'),
          'Ticket Packages',
        );

        this.isArchiving.set(null);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/events']);
  }

  private loadPackages(showLoading = true): void {
    const eventId = this.eventId();

    if (!eventId) return;

    if (showLoading) {
      this.isLoading.set(true);
    }

    this.ticketPackageService.getPackages(eventId).subscribe({
      next: (packages) => {
        this.packages.set(packages);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load ticket packages:', error);

        this.feedback.error(
          this.getErrorMessage(error, 'Failed to load ticket packages.'),
          'Ticket Packages',
        );

        this.isLoading.set(false);
      },
    });
  }

  private cleanText(value: string | null): string | null {
    return value?.trim() || null;
  }

  private isValidJson(value: string): boolean {
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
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
}
