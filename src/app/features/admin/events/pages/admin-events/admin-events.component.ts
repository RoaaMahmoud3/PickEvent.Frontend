import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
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

import { AdminEventResponse } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';
import { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';
@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    FormsModule,
    PaginationComponent,
    AdminHelpComponent,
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
  private readonly adminEventsService = inject(AdminEventsService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly router = inject(Router);

  readonly events = signal<AdminEventResponse[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  readonly eventToArchive = signal<AdminEventResponse | null>(null);
  readonly isArchiving = signal(false);

  readonly eventToReactivate = signal<AdminEventResponse | null>(null);
  readonly isReactivating = signal(false);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // Admin guide content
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

  search = '';

  ngOnInit(): void {
    this.loadEvents();
  }

  onSearch(): void {
    this.currentPage.set(1);
    this.loadEvents();
  }

  onSearchInput(value: string): void {
    if (value.trim()) return;

    this.currentPage.set(1);
    this.loadEvents();
  }

  onPageChange(page: number): void {
    if (page === this.currentPage()) return;

    this.currentPage.set(page);
    this.loadEvents();
  }

  createEvent(): void {
    this.router.navigate(['/admin/events/new']);
  }

  editEvent(id: number): void {
    this.router.navigate(['/admin/events', id, 'edit']);
  }

  openBookingConfiguration(id: number): void {
    this.router.navigate(['/admin/events', id, 'booking-configuration']);
  }

  openRecurrence(id: number): void {
    this.router.navigate(['/admin/events', id, 'recurrence']);
  }

  openSessions(id: number): void {
    this.router.navigate(['/admin/events', id, 'sessions']);
  }

  openTicketPackages(id: number): void {
    this.router.navigate(['/admin/events', id, 'ticket-packages']);
  }

  openArchiveModal(event: AdminEventResponse): void {
    if (this.isArchiving() || this.isReactivating()) return;

    this.eventToArchive.set(event);
  }

  closeArchiveModal(): void {
    if (this.isArchiving()) return;

    this.eventToArchive.set(null);
  }

  confirmArchive(): void {
    const event = this.eventToArchive();

    if (!event || this.isArchiving()) return;

    this.isArchiving.set(true);

    this.adminEventsService.archiveEvent(event.id).subscribe({
      next: () => {
        this.eventToArchive.set(null);
        this.isArchiving.set(false);

        this.feedback.remove('Event archived successfully.', 'Event Archived');

        this.loadEvents();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to archive event:', error);

        this.feedback.error(this.getErrorMessage(error, 'Failed to archive event.'), 'Archive Error');

        this.isArchiving.set(false);
      },
    });
  }

  openReactivateModal(event: AdminEventResponse): void {
    if (this.isArchiving() || this.isReactivating()) return;

    this.eventToReactivate.set(event);
  }

  closeReactivateModal(): void {
    if (this.isReactivating()) return;

    this.eventToReactivate.set(null);
  }

  confirmReactivate(): void {
    const event = this.eventToReactivate();

    if (!event || this.isReactivating()) return;

    this.isReactivating.set(true);

    this.adminEventsService.reactivateEvent(event.id).subscribe({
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

  private loadEvents(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.adminEventsService
      .getEvents({
        search: this.search.trim() || undefined,
        pageNumber: this.currentPage(),
        pageSize: 10,
        sort: 'newest',
      })
      .subscribe({
        next: (response) => {
          this.events.set(response.data);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Failed to load admin events:', error);

          const message = this.getErrorMessage(error, 'Failed to load events.');

          this.errorMessage.set(message);
          this.feedback.error(message, 'Events Error');
          this.isLoading.set(false);
        },
      });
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
