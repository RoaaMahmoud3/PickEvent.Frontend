import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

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

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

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
    SkeletonComponent,
    ErrorStateComponent,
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
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly ticketPackageService = inject(AdminEventTicketPackageService);

  private readonly sessionService = inject(AdminEventSessionService);
  private readonly feedback = inject(UiFeedbackService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);
  readonly packages = signal<AdminEventTicketPackageResponse[]>([]);

  readonly isLoading = signal(true);
  readonly isReady = signal(false);
  readonly isSaving = signal(false);
  readonly isArchiving = signal<number | null>(null);

  readonly errorMessage = signal<string | null>(null);
  readonly canRetry = signal(false);

  private requestId = 0;

  // ========================================
  // FORM STATE
  // ========================================

  readonly isFormOpen = signal(false);
  readonly editingPackageId = signal<number | null>(null);
  readonly packageToArchive = signal<AdminEventTicketPackageResponse | null>(null);

  // ========================================
  // SESSION MANAGER STATE
  // ========================================

  readonly sessions = signal<AdminEventSessionResponse[]>([]);
  readonly managingPackage = signal<AdminEventTicketPackageResponse | null>(null);

  readonly linkedSessionIds = signal<number[]>([]);

  readonly isLoadingSessions = signal(false);
  readonly isChangingSessionLink = signal<number | null>(null);

  readonly sessionErrorMessage = signal<string | null>(null);
  readonly sessionCanRetry = signal(false);

  private sessionRequestId = 0;

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // FORM
  // ========================================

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

  // ========================================
  // ADMIN GUIDE
  // ========================================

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

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('id');
      const id = rawId ? Number(rawId) : NaN;

      ++this.requestId;
      ++this.sessionRequestId;

      this.eventId.set(null);
      this.packages.set([]);

      this.isLoading.set(false);
      this.isReady.set(false);
      this.errorMessage.set(null);
      this.canRetry.set(false);

      this.isFormOpen.set(false);
      this.editingPackageId.set(null);
      this.packageToArchive.set(null);

      this.managingPackage.set(null);
      this.sessions.set([]);
      this.linkedSessionIds.set([]);

      this.isLoadingSessions.set(false);
      this.sessionErrorMessage.set(null);
      this.sessionCanRetry.set(false);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.errorMessage.set('Invalid event ID.');
        return;
      }

      this.eventId.set(id);
      this.loadPackages();
    });
  }

  // ========================================
  // BUSY STATE
  // ========================================

  isBusy(): boolean {
    return this.isSaving() || this.isArchiving() !== null || this.isChangingSessionLink() !== null;
  }

  // ========================================
  // CREATE PACKAGE FORM
  // ========================================

  openCreateForm(): void {
    if (!this.isReady() || this.isLoading() || this.isBusy()) {
      return;
    }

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

  // ========================================
  // EDIT PACKAGE FORM
  // ========================================

  editPackage(ticketPackage: AdminEventTicketPackageResponse): void {
    if (!this.isReady() || this.isLoading() || this.isBusy()) {
      return;
    }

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

  // ========================================
  // CLOSE FORM
  // ========================================

  closeForm(): void {
    if (this.isSaving()) {
      return;
    }

    this.isFormOpen.set(false);
    this.editingPackageId.set(null);
  }

  // ========================================
  // SAVE PACKAGE
  // ========================================

  save(): void {
    const eventId = this.eventId();

    if (
      eventId === null ||
      !this.isReady() ||
      this.isLoading() ||
      this.isBusy() ||
      !this.isFormOpen()
    ) {
      return;
    }

    if (this.form.invalid) {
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

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  // ========================================
  // OPEN SESSION MANAGER
  // ========================================

  openSessionManager(ticketPackage: AdminEventTicketPackageResponse): void {
    if (!this.isReady() || this.isLoading() || this.isBusy() || this.isLoadingSessions()) {
      return;
    }

    this.managingPackage.set(ticketPackage);
    this.loadPackageSessions(ticketPackage);
  }

  // ========================================
  // LOAD PACKAGE SESSIONS
  // ========================================

  private loadPackageSessions(ticketPackage: AdminEventTicketPackageResponse): void {
    const eventId = this.eventId();

    if (eventId === null || this.isLoadingSessions()) {
      return;
    }

    const requestId = ++this.sessionRequestId;

    this.sessions.set([]);
    this.linkedSessionIds.set([]);

    this.sessionErrorMessage.set(null);
    this.sessionCanRetry.set(false);
    this.isLoadingSessions.set(true);

    forkJoin({
      sessions: this.sessionService.getSessions(eventId),
      linkedIds: this.ticketPackageService.getLinkedSessions(ticketPackage.id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ sessions, linkedIds }) => {
          if (requestId !== this.sessionRequestId) {
            return;
          }

          this.sessions.set(sessions);
          this.linkedSessionIds.set(linkedIds);

          this.isLoadingSessions.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.sessionRequestId) {
            return;
          }

          console.error('Failed to load package sessions:', error);

          this.isLoadingSessions.set(false);

          this.sessionErrorMessage.set(
            this.getErrorMessage(error, 'Could not load package sessions. Please try again.'),
          );

          this.sessionCanRetry.set(
            error.status === 0 ||
              error.status === 408 ||
              error.status === 429 ||
              error.status >= 500,
          );
        },
      });
  }

  // ========================================
  // RETRY SESSION MANAGER
  // ========================================

  retrySessionLoad(): void {
    const ticketPackage = this.managingPackage();

    if (
      !ticketPackage ||
      !this.sessionCanRetry() ||
      this.isLoadingSessions() ||
      this.isChangingSessionLink() !== null
    ) {
      return;
    }

    this.loadPackageSessions(ticketPackage);
  }

  // ========================================
  // CLOSE SESSION MANAGER
  // ========================================

  closeSessionManager(): void {
    if (this.isChangingSessionLink() !== null) {
      return;
    }

    ++this.sessionRequestId;

    this.managingPackage.set(null);
    this.sessions.set([]);
    this.linkedSessionIds.set([]);

    this.isLoadingSessions.set(false);
    this.sessionErrorMessage.set(null);
    this.sessionCanRetry.set(false);
  }

  // ========================================
  // SESSION LINK HELPERS
  // ========================================

  isSessionLinked(sessionId: number): boolean {
    return this.linkedSessionIds().includes(sessionId);
  }

  // ========================================
  // LINK / UNLINK SESSION
  // ========================================

  toggleSessionLink(sessionId: number): void {
    const ticketPackage = this.managingPackage();

    if (!ticketPackage || this.isLoadingSessions() || this.sessionErrorMessage() || this.isBusy()) {
      return;
    }

    const linked = this.isSessionLinked(sessionId);

    this.isChangingSessionLink.set(sessionId);

    const request$ = linked
      ? this.ticketPackageService.unlinkSession(ticketPackage.id, sessionId)
      : this.ticketPackageService.linkSession(ticketPackage.id, sessionId);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  // ========================================
  // OPEN ARCHIVE MODAL
  // ========================================

  openArchiveModal(ticketPackage: AdminEventTicketPackageResponse): void {
    if (!this.isReady() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.packageToArchive.set(ticketPackage);
  }

  // ========================================
  // CLOSE ARCHIVE MODAL
  // ========================================

  closeArchiveModal(): void {
    if (this.isArchiving() !== null) {
      return;
    }

    this.packageToArchive.set(null);
  }

  // ========================================
  // CONFIRM ARCHIVE
  // ========================================

  confirmArchive(): void {
    const ticketPackage = this.packageToArchive();

    if (!ticketPackage || !this.isReady() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.isArchiving.set(ticketPackage.id);

    this.ticketPackageService
      .archivePackage(ticketPackage.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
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

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    void this.router.navigate(['/admin/events']);
  }

  // ========================================
  // LOAD PACKAGES
  // ========================================

  private loadPackages(showLoading = true): void {
    const eventId = this.eventId();

    if (eventId === null) {
      return;
    }

    const requestId = ++this.requestId;

    if (showLoading) {
      this.isLoading.set(true);
    }

    this.errorMessage.set(null);
    this.canRetry.set(false);

    this.ticketPackageService
      .getPackages(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (packages) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.packages.set(packages);
          this.isLoading.set(false);
          this.isReady.set(true);
          this.errorMessage.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load ticket packages:', error);

          this.isLoading.set(false);
          this.isReady.set(false);

          if (error.status === 404 && error.error?.title === 'Event.NotFound') {
            this.errorMessage.set('Event not found or no longer active.');

            this.canRetry.set(false);
            return;
          }

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load ticket packages. Please try again.'),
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
  // RETRY PACKAGES
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isBusy()) {
      return;
    }

    this.loadPackages();
  }

  // ========================================
  // TEXT HELPERS
  // ========================================

  private cleanText(value: string | null): string | null {
    return value?.trim() || null;
  }

  // ========================================
  // JSON VALIDATION
  // ========================================

  private isValidJson(value: string): boolean {
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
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
