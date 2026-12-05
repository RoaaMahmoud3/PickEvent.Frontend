import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { BookingItemComponent } from '../../components/booking-item/booking-item.component';

import { BookingListItemResponse } from '../../models/booking.model';

import { BookingService } from '../../services/booking.service';

// ========================================
// BOOKING PAGE CACHE MODEL
// ========================================

interface BookingsPageState {
  userId: number;
  sessionVersion: number;

  bookings: BookingListItemResponse[];

  currentPage: number;
  totalPages: number;
  pageSize: number;

  requestedPage: number;

  resultsCurrent: boolean;

  savedAt: number;
}

// ========================================
// SESSION-AWARE CACHE
// ========================================

// Booking list responses are language-independent.
// Cached raw values can safely be reused across
// language changes.

let cachedBookingsPage: BookingsPageState | null = null;

const BOOKINGS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-bookings-page',
  standalone: true,
  imports: [BookingItemComponent, PaginationComponent, SkeletonComponent, ErrorStateComponent],
  templateUrl: './bookings-page.component.html',
  styleUrl: './bookings-page.component.css',
})
export class BookingsPageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly bookingService = inject(BookingService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private destroyed = false;

  // ========================================
  // REQUEST STATE
  // ========================================

  private requestId = 0;

  private bookingsRequest?: Subscription;

  private resultsCurrent = false;

  private requestedPage = 1;

  // ========================================
  // BOOKINGS AND PAGINATION
  // ========================================

  readonly bookings = signal<BookingListItemResponse[]>([]);

  readonly currentPage = signal(1);

  readonly totalPages = signal(1);

  readonly pageSize = signal(20);

  // ========================================
  // LOADING AND ERROR
  // ========================================

  readonly isLoading = signal(true);

  readonly hasError = signal(false);

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    if (this.restorePreviousState()) {
      this.loadBookings(this.requestedPage);

      return;
    }

    this.loadBookings(1);
  }

  ngOnDestroy(): void {
    this.saveCurrentState();

    this.destroyed = true;

    this.cancelBookingsRequest();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      !this.destroyed &&
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private cancelBookingsRequest(): void {
    this.requestId++;

    this.bookingsRequest?.unsubscribe();

    this.bookingsRequest = undefined;
  }

  // ========================================
  // RESTORE CACHE
  // ========================================

  private restorePreviousState(): boolean {
    const cached = cachedBookingsPage;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > BOOKINGS_CACHE_DURATION;

    const validSession =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion;

    if (!validSession || expired) {
      cachedBookingsPage = null;

      return false;
    }

    this.pageSize.set(cached.pageSize);

    this.currentPage.set(cached.currentPage);

    this.totalPages.set(cached.totalPages);

    this.requestedPage = cached.requestedPage;

    this.resultsCurrent = cached.resultsCurrent && cached.currentPage === cached.requestedPage;

    this.bookings.set(this.resultsCurrent ? [...cached.bookings] : []);

    this.hasError.set(false);

    this.isLoading.set(!this.resultsCurrent);

    return true;
  }

  // ========================================
  // SAVE CACHE
  // ========================================

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    const resultsCurrent = this.resultsCurrent && this.currentPage() === this.requestedPage;

    cachedBookingsPage = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      bookings: resultsCurrent ? [...this.bookings()] : [],

      currentPage: this.currentPage(),

      totalPages: this.totalPages(),

      pageSize: this.pageSize(),

      requestedPage: this.requestedPage,

      resultsCurrent,

      savedAt: Date.now(),
    };
  }

  // ========================================
  // LOAD BOOKINGS
  // ========================================

  loadBookings(pageNumber: number = 1): void {
    if (!this.isSameSession() || !Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    const isSameDisplayedPage = this.resultsCurrent && this.currentPage() === pageNumber;

    this.cancelBookingsRequest();

    this.requestedPage = pageNumber;

    this.hasError.set(false);

    if (!isSameDisplayedPage) {
      this.resultsCurrent = false;

      this.bookings.set([]);

      this.isLoading.set(true);
    } else {
      // Preserve valid cached content.
      this.isLoading.set(false);
    }

    const requestId = this.requestId;

    const isCurrent = (): boolean => this.isSameSession() && requestId === this.requestId;

    this.bookingsRequest = this.bookingService
      .getBookings(pageNumber, this.pageSize())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          this.bookings.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(Math.max(1, response.totalPages));

          this.requestedPage = response.currentPage;

          this.resultsCurrent = true;

          this.isLoading.set(false);

          this.hasError.set(false);

          this.saveCurrentState();
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Bookings error:', error);

          this.isLoading.set(false);

          if (!isSameDisplayedPage) {
            this.resultsCurrent = false;

            this.hasError.set(true);
          } else {
            // Keep valid cached results if
            // a background refresh fails.
            this.hasError.set(false);
          }

          this.saveCurrentState();

          this.feedback.error(
            this.translation.t(
              isSameDisplayedPage ? 'booking.listRefreshError' : 'booking.listError',
            ),
            this.translation.t('nav.bookings'),
          );
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.isLoading() || !this.isSameSession()) {
      return;
    }

    this.loadBookings(this.requestedPage);
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(pageNumber: number): void {
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > this.totalPages()) {
      return;
    }

    if (this.resultsCurrent && pageNumber === this.currentPage()) {
      return;
    }

    this.loadBookings(pageNumber);
  }
}
