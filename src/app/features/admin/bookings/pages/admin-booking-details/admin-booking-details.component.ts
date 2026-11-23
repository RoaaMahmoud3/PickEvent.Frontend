import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePackage,
  LucideReceiptText,
  LucideTicket,
  LucideUserRound,
} from '@lucide/angular';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminBookingDetails } from '../../models/admin-booking.model';
import { AdminBookingsService } from '../../services/admin-bookings.service';

@Component({
  selector: 'app-admin-booking-details',
  standalone: true,
  imports: [
    DatePipe,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCalendarDays,
    LucidePackage,
    LucideReceiptText,
    LucideTicket,
    LucideUserRound,
  ],
  templateUrl: './admin-booking-details.component.html',
  styleUrl: './admin-booking-details.component.css',
})
export class AdminBookingDetailsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bookingsService = inject(AdminBookingsService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly booking = signal<AdminBookingDetails | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly canRetry = signal(false);

  private bookingId: number | null = null;
  private requestId = 0;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('id');
      const id = rawId ? Number(rawId) : NaN;

      ++this.requestId;
      this.booking.set(null);
      this.errorMessage.set(null);
      this.canRetry.set(false);
      this.isLoading.set(false);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.bookingId = null;
        this.errorMessage.set('Invalid booking ID.');
        return;
      }

      this.bookingId = id;
      this.loadBooking();
    });
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    void this.router.navigate(['/admin/bookings']);
  }

  // ========================================
  // LOAD BOOKING DETAILS
  // ========================================

  loadBooking(): void {
    const id = this.bookingId;

    if (id === null || this.isLoading()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.canRetry.set(false);

    this.bookingsService
      .getBookingById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.booking.set(response);
          this.isLoading.set(false);
          this.errorMessage.set(null);
          this.canRetry.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load booking details:', error);

          this.booking.set(null);
          this.isLoading.set(false);

          if (error.status === 404) {
            this.errorMessage.set('Booking not found.');
            this.canRetry.set(false);
            return;
          }

          if (error.status === 400) {
            this.errorMessage.set(this.getErrorMessage(error, 'Invalid booking request.'));
            this.canRetry.set(false);
            return;
          }

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load booking details. Please try again.'),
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
    if (!this.canRetry() || this.isLoading()) {
      return;
    }

    this.loadBooking();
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
