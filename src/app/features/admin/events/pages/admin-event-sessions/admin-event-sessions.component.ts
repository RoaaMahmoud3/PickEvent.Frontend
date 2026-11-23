import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LucideArrowLeft,
  LucideCalendarClock,
  LucidePencil,
  LucidePlus,
  LucideSave,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import {
  AdminEventSessionRequest,
  AdminEventSessionResponse,
} from '../../models/admin-event-session.model';

import { AdminEventSessionService } from '../../services/admin-event-session.service';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

@Component({
  selector: 'app-admin-event-sessions',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCalendarClock,
    LucidePencil,
    LucidePlus,
    LucideSave,
    LucideTrash2,
    LucideX,
    AdminHelpComponent,
  ],
  templateUrl: './admin-event-sessions.component.html',
  styleUrl: './admin-event-sessions.component.css',
})
export class AdminEventSessionsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sessionService = inject(AdminEventSessionService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);
  readonly sessions = signal<AdminEventSessionResponse[]>([]);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isArchiving = signal<number | null>(null);

  readonly errorMessage = signal<string | null>(null);
  readonly canRetry = signal(false);
  readonly isReady = signal(false);

  private requestId = 0;

  // ========================================
  // FORM STATE
  // ========================================

  readonly isFormOpen = signal(false);
  readonly editingSessionId = signal<number | null>(null);
  readonly sessionToArchive = signal<AdminEventSessionResponse | null>(null);

  readonly dateRangeError = signal<string | null>(null);

  // ========================================
  // FORM
  // ========================================

  readonly form = this.fb.group({
    startDateTime: this.fb.control('', {
      nonNullable: true,
      validators: Validators.required,
    }),

    endDateTime: this.fb.control<string | null>(null),

    venue: this.fb.control<string | null>(null, Validators.maxLength(200)),

    hall: this.fb.control<string | null>(null, Validators.maxLength(200)),

    capacity: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),

    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),

    isBookableSeparately: this.fb.control(true, {
      nonNullable: true,
    }),

    detailsJson: this.fb.control<string | null>(null),
  });

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Session types',
      items: [
        {
          title: 'Manual Session',
          description:
            'A manual session is created directly by the admin and can be edited or archived from this page.',
        },
        {
          title: 'Generated Session',
          description:
            'A generated session is created automatically from an event recurrence rule. It is read-only here and should be managed through Recurrence.',
        },
      ],
    },
    {
      title: 'Date & location',
      items: [
        {
          title: 'Start Date & Time',
          description: 'Defines when the session begins and is required for every manual session.',
        },
        {
          title: 'End Date & Time',
          description:
            'Optional, but when provided it must be later than the session start date and time.',
        },
        {
          title: 'Venue & Hall',
          description:
            'Optional location information specific to this session. Use these when the session takes place in a different venue or hall.',
        },
      ],
    },
    {
      title: 'Capacity & pricing',
      items: [
        {
          title: 'Capacity',
          description:
            'The maximum number of tickets available for this session. It cannot be lower than the number of tickets already booked.',
        },
        {
          title: 'Available Tickets',
          description:
            'Shows how many tickets are still available after existing bookings. This value is maintained from the session capacity and bookings.',
        },
        {
          title: 'Price',
          description:
            'Sets the price for this specific session. A value of 0 can be used for a free session.',
        },
      ],
    },
    {
      title: 'Booking behaviour',
      items: [
        {
          title: 'Bookable Separately',
          description:
            'Enable this when users are allowed to select and book this session as an individual booking option.',
        },
        {
          title: 'Details JSON',
          description:
            'Optional structured information for session-specific details that are not covered by the standard fields.',
        },
      ],
    },
    {
      title: 'Managing sessions',
      items: [
        {
          title: 'Edit',
          description:
            'Only manual sessions can be edited from this page. Generated sessions follow their recurrence rule.',
        },
        {
          title: 'Archive',
          description:
            'Archiving removes a manual session from the active session list without permanently deleting its stored record.',
        },
        {
          title: 'Recurrence',
          description:
            'To change generated session dates, timing or generation rules, update the event recurrence instead of editing the session directly.',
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
      this.sessions.set([]);

      this.isLoading.set(false);
      this.isReady.set(false);
      this.errorMessage.set(null);
      this.canRetry.set(false);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.errorMessage.set('Invalid event ID.');
        return;
      }

      this.eventId.set(id);
      this.loadSessions();
    });
  }

  // ========================================
  // CREATE SESSION FORM
  // ========================================

  openCreateForm(): void {
    if (!this.isReady() || this.isLoading() || this.isSaving() || this.isArchiving() !== null) {
      return;
    }

    this.editingSessionId.set(null);
    this.dateRangeError.set(null);

    this.form.reset({
      startDateTime: '',
      endDateTime: null,
      venue: null,
      hall: null,
      capacity: null,
      price: null,
      isBookableSeparately: true,
      detailsJson: null,
    });

    this.isFormOpen.set(true);
  }

  // ========================================
  // EDIT SESSION FORM
  // ========================================

  editSession(session: AdminEventSessionResponse): void {
    if (!this.isReady() || this.isLoading() || this.isSaving() || this.isArchiving() !== null) {
      return;
    }

    if (session.eventRecurrenceId !== null) {
      this.feedback.info(
        'Recurrence-generated sessions cannot be edited manually.',
        'Generated Session',
      );
      return;
    }

    this.editingSessionId.set(session.id);
    this.dateRangeError.set(null);

    this.form.patchValue({
      startDateTime: this.toDateTimeInput(session.startDateTime),
      endDateTime: this.toDateTimeInput(session.endDateTime),
      venue: session.venue,
      hall: session.hall,
      capacity: session.capacity,
      price: session.price,
      isBookableSeparately: session.isBookableSeparately,
      detailsJson: session.detailsJson,
    });

    this.isFormOpen.set(true);
  }

  // ========================================
  // CLOSE SESSION FORM
  // ========================================

  closeForm(): void {
    if (this.isSaving()) {
      return;
    }

    this.isFormOpen.set(false);
    this.editingSessionId.set(null);
    this.dateRangeError.set(null);
  }

  // ========================================
  // SAVE SESSION
  // ========================================

  save(): void {
    const eventId = this.eventId();

    if (!this.isReady() || this.isLoading() || this.isArchiving() !== null || !this.isFormOpen()) {
      return;
    }

    if (!eventId || this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();

    this.dateRangeError.set(null);

    if (
      rawValue.endDateTime &&
      rawValue.startDateTime &&
      rawValue.endDateTime <= rawValue.startDateTime
    ) {
      this.dateRangeError.set('End date/time must be later than start date/time.');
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

    if (rawValue.capacity === null || rawValue.price === null) {
      return;
    }

    const payload: AdminEventSessionRequest = {
      startDateTime: rawValue.startDateTime,
      endDateTime: rawValue.endDateTime || null,
      venue: this.cleanText(rawValue.venue),
      hall: this.cleanText(rawValue.hall),
      capacity: rawValue.capacity,
      price: rawValue.price,
      isBookableSeparately: rawValue.isBookableSeparately,
      detailsJson,
    };

    const sessionId = this.editingSessionId();

    const request$ = sessionId
      ? this.sessionService.updateSession(sessionId, payload)
      : this.sessionService.createSession(eventId, payload);

    this.isSaving.set(true);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);

        this.feedback.success(
          sessionId ? 'Session updated successfully.' : 'Session created successfully.',
          'Success',
        );

        this.closeForm();
        this.loadSessions(false);
      },

      error: (error: HttpErrorResponse) => {
        console.error('Failed to save session:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to save session.'), 'Sessions');

        this.isSaving.set(false);
      },
    });
  }

  // ========================================
  // ARCHIVE SESSION
  // ========================================

  archiveSession(session: AdminEventSessionResponse): void {
    if (!this.isReady() || this.isLoading() || this.isSaving()) {
      return;
    }

    if (session.eventRecurrenceId !== null) {
      this.feedback.info(
        'Recurrence-generated sessions cannot be archived manually.',
        'Generated Session',
      );
      return;
    }

    if (this.isArchiving() !== null) {
      return;
    }

    this.sessionToArchive.set(session);
  }

  // ========================================
  // CANCEL ARCHIVE
  // ========================================

  cancelArchive(): void {
    if (this.isArchiving() !== null) {
      return;
    }

    this.sessionToArchive.set(null);
  }

  // ========================================
  // CONFIRM ARCHIVE
  // ========================================

  confirmArchive(): void {
    const session = this.sessionToArchive();

    if (!this.isReady() || this.isLoading() || this.isSaving()) {
      return;
    }

    if (!session || this.isArchiving() !== null) {
      return;
    }

    this.isArchiving.set(session.id);

    this.sessionService
      .archiveSession(session.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.feedback.remove('Session archived successfully.', 'Success');

          this.isArchiving.set(null);
          this.sessionToArchive.set(null);

          this.loadSessions(false);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to archive session:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to archive session.'),
            'Sessions',
          );

          this.isArchiving.set(null);
        },
      });
  }

  // ========================================
  // SESSION HELPERS
  // ========================================

  isGeneratedSession(session: AdminEventSessionResponse): boolean {
    return session.eventRecurrenceId !== null;
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    this.router.navigate(['/admin/events']);
  }

  // ========================================
  // LOAD SESSIONS
  // ========================================

  private loadSessions(showLoading = true): void {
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

    this.sessionService
      .getSessions(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.sessions.set(sessions);
          this.isLoading.set(false);
          this.isReady.set(true);
          this.errorMessage.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load sessions:', error);

          this.isLoading.set(false);
          this.isReady.set(false);

          if (error.status === 404 && error.error?.title === 'Event.NotFound') {
            this.errorMessage.set('Event not found or no longer active.');

            this.canRetry.set(false);
            return;
          }

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load sessions. Please try again.'),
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
    if (!this.canRetry() || this.isLoading() || this.isSaving() || this.isArchiving() !== null) {
      return;
    }

    this.loadSessions();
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

  // ========================================
  // DATE HELPERS
  // ========================================

  private toDateTimeInput(value: string | null): string {
    return value ? value.slice(0, 16) : '';
  }
}
