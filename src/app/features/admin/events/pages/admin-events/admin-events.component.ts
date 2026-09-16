import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideArchive,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideX,
} from '@lucide/angular';
import { ToastrService } from '@openng/ngx-toastr';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { AdminEventResponse } from '../../models/admin-event.model';
import { AdminEventsService } from '../../services/admin-events.service';

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    FormsModule,
    PaginationComponent,
    LucideSearch,
    LucidePlus,
    LucidePencil,
    LucideArchive,
    LucideRotateCcw,
    LucideX,
  ],
  templateUrl: './admin-events.component.html',
  styleUrl: './admin-events.component.css',
})
export class AdminEventsComponent implements OnInit {
  private readonly adminEventsService = inject(AdminEventsService);
  private readonly toastr = inject(ToastrService);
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
    this.currentPage.set(page);
    this.loadEvents();
  }

  createEvent(): void {
    this.router.navigate(['/admin/events/new']);
  }

  editEvent(id: number): void {
    this.router.navigate(['/admin/events', id, 'edit']);
  }

  openArchiveModal(event: AdminEventResponse): void {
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

        this.toastr.success('Event archived successfully.', 'Event Archived');

        this.loadEvents();
      },
      error: (error) => {
        console.error('Failed to archive event:', error);

        const message = error.error?.detail ?? 'Failed to archive event.';

        this.toastr.error(message, 'Archive Error');
        this.isArchiving.set(false);
      },
    });
  }

  openReactivateModal(event: AdminEventResponse): void {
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

        this.toastr.success('Event reactivated successfully.', 'Event Reactivated');

        this.loadEvents();
      },
      error: (error) => {
        console.error('Failed to reactivate event:', error);

        const message = error.error?.detail ?? 'Failed to reactivate event.';

        this.toastr.error(message, 'Reactivate Error');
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
        error: (error) => {
          console.error('Failed to load admin events:', error);

          const message = error.error?.detail ?? 'Failed to load events.';

          this.errorMessage.set(message);
          this.toastr.error(message, 'Events Error');
          this.isLoading.set(false);
        },
      });
  }
}
