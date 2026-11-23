import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  LucideArchive,
  LucideCalendarClock,
  LucideCalendarDays,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideSettings2,
  LucideTicket,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { AdminEventResponse } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    FormsModule,
    PaginationComponent,
    AdminHelpComponent,
    SkeletonComponent,
    ErrorStateComponent,
    LucideSearch,
    LucidePlus,
    LucidePencil,
    LucideSettings2,
    LucideCalendarDays,
    LucideArchive,
    LucideRotateCcw,
    LucideX,
    LucideCalendarClock,
    LucideTicket,
  ],
  templateUrl: './admin-events.component.html',
  styleUrl: './admin-events.component.css',
})
export class AdminEventsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly adminEventsService = inject(AdminEventsService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly events = signal<AdminEventResponse[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private requestId = 0;
  private requestedPage = 1;
  private appliedSearch = '';

  // ========================================
  // PAGINATION
  // ========================================

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  private readonly pageSize = 10;

  // ========================================
  // SEARCH
  // ========================================

  search = '';

  // ========================================
  // ARCHIVE STATE
  // ========================================

  readonly eventToArchive = signal<AdminEventResponse | null>(null);
  readonly isArchiving = signal(false);

  // ========================================
  // REACTIVATE STATE
  // ========================================

  readonly eventToReactivate = signal<AdminEventResponse | null>(null);
  readonly isReactivating = signal(false);

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections: AdminHelpSection[] = [
    {
      title: 'Event management',
      items: [
        {
          title: 'New event',
          description:
            'Create a new event and add its main information, including category, location, organizer, pricing and capacity.',
        },
        {
          title: 'Edit event',
          description:
            'Update the main details of an existing event. Booking rules, recurrence, sessions and ticket packages are managed separately.',
        },
        {
          title: 'Archive event',
          description:
            'Archive an event when it should no longer appear as active. The event remains stored and can be reactivated later.',
        },
        {
          title: 'Reactivate event',
          description: 'Restore an archived event and make it active again.',
        },
      ],
    },
    {
      title: 'Booking & scheduling',
      items: [
        {
          title: 'Booking Configuration',
          description:
            'Control how users book the event, including booking model, pricing type, people limits and time-slot settings.',
        },
        {
          title: 'Recurrence',
          description:
            'Define a repeating schedule and automatically generate future event sessions.',
        },
        {
          title: 'Sessions',
          description:
            'Create manual sessions and review sessions generated automatically from a recurrence rule.',
        },
        {
          title: 'Ticket Packages',
          description:
            'Create additional ticket options with their own price and capacity, and link them to relevant sessions.',
        },
      ],
    },
    {
      title: 'Finding events',
      items: [
        {
          title: 'Search',
          description:
            'Search the event list by event name. Clearing the search returns the full list.',
        },
        {
          title: 'Pagination',
          description:
            'Use the page controls at the bottom of the list to move between event records.',
        },
      ],
    },
  ];

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadEvents();
  }

  // ========================================
  // SEARCH EVENTS
  // ========================================

  onSearch(): void {
    this.appliedSearch = this.search.trim();
    this.requestedPage = 1;
    this.loadEvents();
  }

  onSearchInput(value: string): void {
    if (value.trim()) {
      return;
    }

    this.search = '';
    this.appliedSearch = '';
    this.requestedPage = 1;
    this.loadEvents();
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(page: number): void {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > this.totalPages() ||
      (page === this.requestedPage && !this.errorMessage())
    ) {
      return;
    }

    this.requestedPage = page;
    this.loadEvents();
  }

  // ========================================
  // EVENT NAVIGATION
  // ========================================

  createEvent(): void {
    void this.router.navigate(['/admin/events/new']);
  }

  editEvent(id: number): void {
    void this.router.navigate(['/admin/events', id, 'edit']);
  }

  openBookingConfiguration(id: number): void {
    void this.router.navigate(['/admin/events', id, 'booking-configuration']);
  }

  openRecurrence(id: number): void {
    void this.router.navigate(['/admin/events', id, 'recurrence']);
  }

  openSessions(id: number): void {
    void this.router.navigate(['/admin/events', id, 'sessions']);
  }

  openTicketPackages(id: number): void {
    void this.router.navigate(['/admin/events', id, 'ticket-packages']);
  }

  // ========================================
  // ARCHIVE MODAL
  // ========================================

  openArchiveModal(event: AdminEventResponse): void {
    if (this.isArchiving() || this.isReactivating()) {
      return;
    }

    this.eventToArchive.set(event);
  }

  closeArchiveModal(): void {
    if (this.isArchiving()) {
      return;
    }

    this.eventToArchive.set(null);
  }

  // ========================================
  // ARCHIVE EVENT
  // ========================================

  confirmArchive(): void {
    const event = this.eventToArchive();

    if (!event || this.isArchiving() || this.isReactivating()) {
      return;
    }

    this.isArchiving.set(true);

    this.adminEventsService
      .archiveEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.eventToArchive.set(null);
          this.isArchiving.set(false);

          this.feedback.remove('Event archived successfully.', 'Event Archived');

          this.loadEvents();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to archive event:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to archive event.'),
            'Archive Error',
          );

          this.isArchiving.set(false);
        },
      });
  }

  // ========================================
  // REACTIVATE MODAL
  // ========================================

  openReactivateModal(event: AdminEventResponse): void {
    if (this.isArchiving() || this.isReactivating()) {
      return;
    }

    this.eventToReactivate.set(event);
  }

  closeReactivateModal(): void {
    if (this.isReactivating()) {
      return;
    }

    this.eventToReactivate.set(null);
  }

  // ========================================
  // REACTIVATE EVENT
  // ========================================

  confirmReactivate(): void {
    const event = this.eventToReactivate();

    if (!event || this.isReactivating() || this.isArchiving()) {
      return;
    }

    this.isReactivating.set(true);

    this.adminEventsService
      .reactivateEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.eventToReactivate.set(null);
          this.isReactivating.set(false);

          this.feedback.success('Event reactivated successfully.', 'Event Reactivated');

          this.loadEvents();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to reactivate event:', error);

          this.feedback.error(
            this.getErrorMessage(error, 'Failed to reactivate event.'),
            'Reactivate Error',
          );

          this.isReactivating.set(false);
        },
      });
  }

  // ========================================
  // LOAD EVENTS
  // ========================================

  loadEvents(): void {
    const requestId = ++this.requestId;
    const pageNumber = this.requestedPage;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.adminEventsService
      .getEvents({
        search: this.appliedSearch || undefined,
        pageNumber,
        pageSize: this.pageSize,
        sort: 'newest',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.events.set(response.data);
          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);

          this.requestedPage = response.currentPage;

          this.isLoading.set(false);
          this.errorMessage.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load admin events:', error);

          const message = this.getErrorMessage(error, 'Could not load events. Please try again.');

          this.isLoading.set(false);
          this.errorMessage.set(message);
        },
      });
  }

  // ========================================
  // RETRY EVENTS
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadEvents();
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
