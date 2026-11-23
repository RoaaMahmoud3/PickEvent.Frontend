import { CommonModule } from '@angular/common';

import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { LucideCalendarDays, LucideMapPin, LucideTicket, LucideUsers } from '@lucide/angular';

import * as QRCode from 'qrcode';

import {
  getBookingStatusClass,
  getPaymentStatusClass,
} from '../../../../../shared/helpers/status-class.helper';

import { BookingDetailsResponse, BookingItemDetailsResponse } from '../../models/booking.model';

import { BookingService } from '../../services/booking.service';
import { PaymentService } from '../../../payment/services/payment.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { CalendarDateService } from '../../../calendar/services/calendar-date.service';
import { CalendarSelectionService } from '../../../calendar/services/calendar-selection.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

@Component({
  selector: 'app-booking-details-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    LucideCalendarDays,
    LucideMapPin,
    LucideTicket,
    LucideUsers,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './booking-details-page.component.html',
  styleUrl: './booking-details-page.component.css',
})
export class BookingDetailsPageComponent implements OnInit, OnDestroy {
  // -----------------------------------------
  // DEPENDENCY INJECTION
  // -----------------------------------------

  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly bookingService = inject(BookingService);
  private readonly paymentService = inject(PaymentService);

  private readonly feedback = inject(UiFeedbackService);
  private readonly dates = inject(CalendarDateService);

  readonly calendar = inject(CalendarSelectionService);

  // -----------------------------------------
  // BOOKING AND UI STATE
  // -----------------------------------------

  readonly booking = signal<BookingDetailsResponse | null>(null);

  readonly qrCodes = signal<Record<number, string>>({});

  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly hasInvalidBookingId = signal(false);

  // Payment loading is separate from page loading.
  // Retrying payment must not replace the page with a Skeleton.
  readonly isRetryingPayment = signal(false);

  // -----------------------------------------
  // REQUEST MANAGEMENT
  // -----------------------------------------

  private bookingId: number | null = null;
  private bookingRequest?: Subscription;

  // Used to ignore responses from outdated requests,
  // including asynchronous QR code generation.
  private requestVersion = 0;

  private destroyed = false;

  // -----------------------------------------
  // LIFECYCLE
  // -----------------------------------------

  ngOnInit(): void {
    this.calendar.refresh();

    // Listen for route changes so the correct booking
    // is loaded even when Angular reuses this component.
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('bookingId');

      const parsedId = rawId === null || rawId.trim() === '' ? NaN : Number(rawId);

      // Booking IDs must be valid positive integers.
      // Invalid IDs display an Error State instead
      // of leaving the page blank.
      if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
        this.bookingId = null;

        this.invalidateCurrentRequest();

        this.booking.set(null);
        this.qrCodes.set({});

        this.isLoading.set(false);
        this.hasInvalidBookingId.set(true);

        this.loadError.set(
          'This booking link is invalid. Please return to My Bookings and select a booking.',
        );

        return;
      }

      this.bookingId = parsedId;

      this.loadBooking(parsedId);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    // Cancel any active booking request and invalidate
    // pending asynchronous QR generation.
    this.invalidateCurrentRequest();
  }

  // -----------------------------------------
  // BOOKING LOADING AND ERROR HANDLING
  // -----------------------------------------

  loadBooking(bookingId: number): void {
    // Prevent an older API response from overwriting
    // the booking currently being requested.
    this.invalidateCurrentRequest();

    const currentVersion = this.requestVersion;

    // Reset only booking-related display state.
    // Calendar and payment business logic remain separate.
    this.booking.set(null);
    this.qrCodes.set({});

    this.loadError.set(null);
    this.hasInvalidBookingId.set(false);
    this.isLoading.set(true);

    this.bookingRequest = this.bookingService
      .getBookingById(bookingId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isCurrentRequest(currentVersion)) {
            return;
          }

          this.booking.set(response);
          this.isLoading.set(false);

          // QR codes are generated only for confirmed bookings.
          if (response.status.toLowerCase() === 'confirmed') {
            void this.generateQrCodes(response, currentVersion);
          } else {
            this.qrCodes.set({});
          }
        },

        error: (error) => {
          if (!this.isCurrentRequest(currentVersion)) {
            return;
          }

          console.error('Failed to load booking', error);

          this.booking.set(null);
          this.qrCodes.set({});
          this.isLoading.set(false);

          // Provide a useful message according to
          // the failure returned by the API.
          if (error?.status === 404) {
            this.loadError.set('This booking could not be found. Please check My Bookings.');
          } else if (error?.status === 403) {
            this.loadError.set('You do not have permission to view this booking.');
          } else {
            this.loadError.set('Could not load your booking details. Please try again.');
          }

          this.feedback.error('Could not load your booking details.', 'Booking');
        },
      });
  }

  retryLoad(): void {
    // Retry the original booking ID.
    // Ignore duplicate attempts while loading.
    if (this.bookingId === null || this.isLoading()) {
      return;
    }

    this.loadBooking(this.bookingId);
  }

  // -----------------------------------------
  // REQUEST SAFETY
  // -----------------------------------------

  private invalidateCurrentRequest(): void {
    this.requestVersion++;

    this.bookingRequest?.unsubscribe();
    this.bookingRequest = undefined;
  }

  private isCurrentRequest(version: number): boolean {
    return !this.destroyed && version === this.requestVersion;
  }

  // -----------------------------------------
  // CALENDAR ACTIONS
  // -----------------------------------------

  // Calendar availability depends on booking confirmation,
  // not whether the event has a session or time slot.
  canAdd(_item: BookingItemDetailsResponse): boolean {
    return this.booking()?.status.toLowerCase() === 'confirmed';
  }

  isAdded(item: BookingItemDetailsResponse): boolean {
    const booking = this.booking();

    return booking ? this.calendar.isSaved(booking.bookingId, item.bookingItemId) : false;
  }

  toggleCalendar(item: BookingItemDetailsResponse): void {
    const booking = this.booking();

    if (!booking || !this.canAdd(item)) {
      return;
    }

    const wasAdded = this.isAdded(item);

    const success = wasAdded
      ? this.calendar.remove(booking.bookingId, item.bookingItemId)
      : this.calendar.add(booking.bookingId, item.bookingItemId);

    if (!success) {
      this.feedback.error('Could not update your calendar.', 'Calendar');

      return;
    }

    this.feedback.success(
      wasAdded ? 'Removed from My Calendar.' : 'Added to My Calendar.',
      'Calendar',
    );
  }

  // -----------------------------------------
  // DATE AND TIME FORMATTING
  // -----------------------------------------

  // Reuse the existing calendar date service
  // to preserve the application's formatting behavior.
  sessionDate(value: string | null): string {
    return this.dates.formatDate(value);
  }

  sessionTime(value: string | null): string {
    return this.dates.formatTime(value);
  }

  // -----------------------------------------
  // PAYMENT RETRY
  // -----------------------------------------

  retryPayment(): void {
    const booking = this.booking();

    // Only eligible pending bookings can retry payment.
    // Prevent duplicate checkout requests.
    if (!booking || !this.canRetryPayment || this.isRetryingPayment()) {
      return;
    }

    this.isRetryingPayment.set(true);

    this.paymentService
      .createCheckout(booking.bookingId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (payment) => {
          // Preserve the existing Paymob return-flow behavior.
          sessionStorage.setItem('paymentBookingId', booking.bookingId.toString());

          window.location.href = payment.checkoutUrl;
        },

        error: (error) => {
          console.error('Failed to retry payment', error);

          this.isRetryingPayment.set(false);

          this.feedback.error(
            'Could not restart the payment process. Please try again.',
            'Payment',
          );
        },
      });
  }

  // -----------------------------------------
  // QR CODE GENERATION
  // -----------------------------------------

  private async generateQrCodes(
    booking: BookingDetailsResponse,
    requestVersion: number,
  ): Promise<void> {
    try {
      const codes: Record<number, string> = {};

      for (const item of booking.items) {
        if (!this.isCurrentRequest(requestVersion)) {
          return;
        }

        codes[item.bookingItemId] = await QRCode.toDataURL(this.getQrValue(booking, item), {
          width: 180,
          margin: 1,
        });
      }

      // QR generation is asynchronous. An older booking
      // must never replace the QR codes of a newer booking.
      if (!this.isCurrentRequest(requestVersion)) {
        return;
      }

      this.qrCodes.set(codes);
    } catch (error) {
      if (!this.isCurrentRequest(requestVersion)) {
        return;
      }

      console.error('Failed to generate QR codes', error);

      this.feedback.error('Could not generate the booking QR code.', 'Booking');
    }
  }

  private getQrValue(booking: BookingDetailsResponse, item: BookingItemDetailsResponse): string {
    // Preserve the existing QR ticket payload format.
    return `BOOKING:${booking.bookingReference}|ITEM:${item.bookingItemId}|EVENT:${item.eventId}`;
  }

  // -----------------------------------------
  // PAYMENT ELIGIBILITY AND STATUS HELPERS
  // -----------------------------------------

  get canRetryPayment(): boolean {
    const booking = this.booking();

    const paymentStatus = booking?.paymentStatus?.toLowerCase();

    return (
      booking?.status.toLowerCase() === 'pending' &&
      booking.totalPrice > 0 &&
      (!paymentStatus || paymentStatus === 'pending' || paymentStatus === 'failed')
    );
  }

  get bookingStatusClass(): string {
    return getBookingStatusClass(this.booking()?.status);
  }

  get paymentStatusClass(): string {
    return getPaymentStatusClass(this.booking()?.paymentStatus);
  }
}
