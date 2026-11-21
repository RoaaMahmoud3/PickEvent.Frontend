import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { BookingItemComponent } from '../../components/booking-item/booking-item.component';
import { BookingListItemResponse } from '../../models/booking.model';
import { BookingService } from '../../services/booking.service';

interface BookingsPageState {
  userId: number;
  sessionVersion: number;

  bookings: BookingListItemResponse[];

  currentPage: number;
  totalPages: number;
  pageSize: number;

  // Tracks a page request that has not
  // completed successfully yet.
  requestedPage: number;

  // True only when the saved bookings
  // match the current displayed page.
  resultsCurrent: boolean;

  savedAt: number;
}

// Temporary in-memory cache.
// No access or refresh tokens are stored.
let cachedBookingsPage: BookingsPageState | null = null;

const BOOKINGS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-bookings-page',
  standalone: true,
  imports: [BookingItemComponent, PaginationComponent],
  templateUrl: './bookings-page.component.html',
  styleUrl: './bookings-page.component.css',
})
export class BookingsPageComponent implements OnInit, OnDestroy {
  private readonly bookingService = inject(BookingService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private requestId = 0;

  private resultsCurrent = false;
  private requestedPage = 1;

  readonly bookings = signal<BookingListItemResponse[]>([]);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly pageSize = signal(20);

  // -----------------------------------------
  // LIFECYCLE
  // -----------------------------------------

  ngOnInit(): void {
    if (this.restorePreviousState()) {
      // Refresh booking/payment statuses from
      // the backend, without resetting to Page 1.
      this.loadBookings(this.requestedPage);
      return;
    }

    this.loadBookings(1);
  }

  ngOnDestroy(): void {
    // Save the selected page before leaving.
    this.saveCurrentState();

    // Prevent responses from an old page
    // instance from changing its state.
    this.requestId++;
  }

  // -----------------------------------------
  // SESSION
  // -----------------------------------------

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // -----------------------------------------
  // CACHE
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

    // Only display cached bookings when they
    // belong to the restored current page.
    if (cached.resultsCurrent) {
      this.bookings.set([...cached.bookings]);
    } else {
      this.bookings.set([]);
    }

    return true;
  }

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    // Keep only results that correspond to
    // the displayed currentPage.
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
  // BOOKINGS
  // -----------------------------------------

  loadBookings(pageNumber: number = 1): void {
    if (!this.isSameSession()) {
      return;
    }

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    const isSameDisplayedPage = this.resultsCurrent && this.currentPage() === pageNumber;

    this.requestedPage = pageNumber;

    // Existing results may remain visible during a background refresh of the same page.
    // For a different page, don't cache old results as the newly requested page.
    if (!isSameDisplayedPage) {
      this.resultsCurrent = false;
      this.bookings.set([]);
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

          // Cache the refreshed booking statuses.
          this.saveCurrentState();
        },

        error: (error) => {
          if (activeRequest !== this.requestId || !this.isSameSession()) {
            return;
          }

          console.error('Bookings error:', error);

          // If a background refresh failed,
          // retain the previously restored page.
          // Otherwise, retry the requested page
          // on the next navigation.
          if (!isSameDisplayedPage) {
            this.resultsCurrent = false;
          }

          this.saveCurrentState();

          this.feedback.error('Could not load your bookings.', 'Bookings');
        },
      });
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
