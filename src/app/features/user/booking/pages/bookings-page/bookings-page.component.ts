import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { BookingItemComponent } from '../../components/booking-item/booking-item.component';
import { BookingListItemResponse } from '../../models/booking.model';
import { BookingService } from '../../services/booking.service';

// -----------------------------------------
// BOOKING PAGE CACHE MODEL
// -----------------------------------------

interface BookingsPageState {
  userId: number;
  sessionVersion: number;

  bookings: BookingListItemResponse[];

  currentPage: number;
  totalPages: number;
  pageSize: number;

  // Tracks the requested page even if its
  // API request has not succeeded yet.
  requestedPage: number;

  // True only when the displayed bookings
  // belong to the current page.
  resultsCurrent: boolean;

  savedAt: number;
}

// -----------------------------------------
// SESSION-AWARE IN-MEMORY CACHE
// -----------------------------------------

// Cache is temporary and limited to the current session.
// Access and refresh tokens are never stored here.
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
  // -----------------------------------------
  // DEPENDENCY INJECTION
  // -----------------------------------------

  private readonly bookingService = inject(BookingService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // -----------------------------------------
  // SESSION AND REQUEST TRACKING
  // -----------------------------------------

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  // Prevent outdated responses from replacing newer results.
  private requestId = 0;

  private resultsCurrent = false;
  private requestedPage = 1;

  // -----------------------------------------
  // BOOKING AND PAGINATION STATE
  // -----------------------------------------

  readonly bookings = signal<BookingListItemResponse[]>([]);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly pageSize = signal(20);

  // -----------------------------------------
  // LOADING AND ERROR STATE
  // -----------------------------------------

  readonly isLoading = signal(true);

  readonly loadError = signal<string | null>(null);

  // -----------------------------------------
  // LIFECYCLE
  // -----------------------------------------

  ngOnInit(): void {
    if (this.restorePreviousState()) {
      // Restore the saved page immediately, then refresh
      // booking/payment statuses without resetting to page 1.
      // Cached results stay visible during this refresh.
      this.loadBookings(this.requestedPage);
      return;
    }

    this.loadBookings(1);
  }

  ngOnDestroy(): void {
    // Preserve pagination and only valid displayed results.
    this.saveCurrentState();

    // Invalidate callbacks from this page instance.
    // takeUntilDestroyed also cleans up subscriptions.
    this.requestId++;
  }

  // -----------------------------------------
  // SESSION VALIDATION
  // -----------------------------------------

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // -----------------------------------------
  // CACHE RESTORATION
  // -----------------------------------------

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
    this.resultsCurrent = cached.resultsCurrent;

    // Only restore booking data when it matches
    // the page currently being displayed.
    if (cached.resultsCurrent) {
      this.bookings.set([...cached.bookings]);
    } else {
      this.bookings.set([]);
    }

    this.loadError.set(null);

    // Valid cached results do not need a Skeleton flash.
    // An empty successful result is valid cached data too.
    this.isLoading.set(!cached.resultsCurrent);

    return true;
  }

  // -----------------------------------------
  // CACHE SAVING
  // -----------------------------------------

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    // Never save stale booking items as results
    // belonging to a different requested page.
    cachedBookingsPage = {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,

      bookings: this.resultsCurrent ? [...this.bookings()] : [],

      currentPage: this.currentPage(),
      totalPages: this.totalPages(),
      pageSize: this.pageSize(),

      requestedPage: this.requestedPage,
      resultsCurrent: this.resultsCurrent,

      savedAt: Date.now(),
    };
  }

  // -----------------------------------------
  // BOOKINGS API LOADING
  // -----------------------------------------

  loadBookings(pageNumber: number = 1): void {
    if (!this.isSameSession()) {
      return;
    }

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    // Keep existing bookings visible when refreshing the same page in the background.
    const isSameDisplayedPage = this.resultsCurrent && this.currentPage() === pageNumber;

    this.requestedPage = pageNumber;

    this.loadError.set(null);

    if (!isSameDisplayedPage) {
      // A different page needs new results.Never display old page data as new page content.
      this.resultsCurrent = false;
      this.bookings.set([]);

      this.isLoading.set(true);
    } else {
      // Background refresh should not replace valid cached content with placeholders.
      this.isLoading.set(false);
    }

    const activeRequest = ++this.requestId;

    this.bookingService
      .getBookings(pageNumber, this.pageSize())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (activeRequest !== this.requestId || !this.isSameSession()) {
            return;
          }

          this.bookings.set(response.data);

          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);

          this.requestedPage = response.currentPage;
          this.resultsCurrent = true;

          this.isLoading.set(false);
          this.loadError.set(null);

          // Save updated booking/payment statuses.
          this.saveCurrentState();
        },

        error: (error) => {
          if (activeRequest !== this.requestId || !this.isSameSession()) {
            return;
          }

          console.error('Bookings error:', error);

          this.isLoading.set(false);

          if (!isSameDisplayedPage) {
            // No valid results exist for this request.
            // Display Error State instead of Empty State.
            this.resultsCurrent = false;

            this.loadError.set('Could not load your bookings. Please try again.');
          } else {
            // Background refresh failed.
            // Keep previously restored bookings visible.
            this.loadError.set(null);
          }

          // Preserve the requested page for retry and the next navigation.
          this.saveCurrentState();

          this.feedback.error('Could not load your bookings.', 'Bookings');
        },
      });
  }

  // -----------------------------------------
  // RETRY FAILED REQUEST
  // -----------------------------------------

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    // Retry the page that actually failed,not automatically the first page.
    this.loadBookings(this.requestedPage);
  }

  // -----------------------------------------
  // PAGINATION
  // -----------------------------------------

  onPageChange(pageNumber: number): void {
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > this.totalPages()) {
      return;
    }

    if (this.resultsCurrent && pageNumber === this.currentPage()) {
      return;
    }

    this.loadBookings(pageNumber);
  }
}
