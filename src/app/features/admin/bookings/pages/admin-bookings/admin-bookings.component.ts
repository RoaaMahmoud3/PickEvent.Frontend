import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { LucideEye, LucideReceiptText } from '@lucide/angular';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminBookingListItem } from '../../models/admin-booking.model';
import { AdminBookingsService } from '../../services/admin-bookings.service';

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    PaginationComponent,
    SkeletonComponent,
    ErrorStateComponent,
    LucideEye,
    LucideReceiptText,
  ],
  templateUrl: './admin-bookings.component.html',
  styleUrl: './admin-bookings.component.css',
})
export class AdminBookingsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly bookingsService = inject(AdminBookingsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly bookings = signal<AdminBookingListItem[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // ========================================
  // PAGINATION
  // ========================================

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  private readonly pageSize = 20;
  private requestedPage = 1;

  // ========================================
  // FILTERS
  // ========================================

  status = '';

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private requestId = 0;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadBookings();
  }

  // ========================================
  // STATUS FILTER
  // ========================================

  onStatusChange(): void {
    this.requestedPage = 1;
    this.loadBookings();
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
    this.loadBookings();
  }

  // ========================================
  // BOOKING NAVIGATION
  // ========================================

  viewBooking(id: number): void {
    void this.router.navigate(['/admin/bookings', id]);
  }

  // ========================================
  // LOAD BOOKINGS
  // ========================================

  loadBookings(): void {
    const requestId = ++this.requestId;

    const pageNumber = this.requestedPage;
    const selectedStatus = this.status;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.bookingsService
      .getBookings({
        pageNumber,
        pageSize: this.pageSize,
        status: selectedStatus || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.requestId) {
            return;
          }

          // Recover if the requested page no longer exists
          if (
            response.data.length === 0 &&
            response.totalCount > 0 &&
            pageNumber > 1 &&
            pageNumber > response.totalPages
          ) {
            this.requestedPage = Math.max(1, response.totalPages);

            this.loadBookings();
            return;
          }

          this.bookings.set(response.data);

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

          console.error('Failed to load admin bookings:', error);

          this.isLoading.set(false);

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load bookings. Please try again.'),
          );
        },
      });
  }

  // ========================================
  // RETRY BOOKINGS
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadBookings();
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
