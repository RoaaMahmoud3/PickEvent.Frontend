import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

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

@Component({
  selector: 'app-booking-details-page',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideCalendarDays, LucideMapPin, LucideTicket, LucideUsers],
  templateUrl: './booking-details-page.component.html',
  styleUrl: './booking-details-page.component.css',
})
export class BookingDetailsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly bookingService = inject(BookingService);
  private readonly paymentService = inject(PaymentService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly dates = inject(CalendarDateService);

  readonly calendar = inject(CalendarSelectionService);

  readonly booking = signal<BookingDetailsResponse | null>(null);
  readonly qrCodes = signal<Record<number, string>>({});
  readonly isRetryingPayment = signal(false);

  ngOnInit(): void {
    this.calendar.refresh();

    const bookingId = Number(this.route.snapshot.paramMap.get('bookingId'));

    if (!bookingId) {
      this.feedback.error('Invalid booking.', 'Booking');
      return;
    }

    this.loadBooking(bookingId);
  }

  loadBooking(bookingId: number): void {
    this.bookingService.getBookingById(bookingId).subscribe({
      next: (response) => {
        this.booking.set(response);

        if (response.status.toLowerCase() === 'confirmed') {
          void this.generateQrCodes(response);
        } else {
          this.qrCodes.set({});
        }
      },
      error: (error) => {
        console.error('Failed to load booking', error);
        this.feedback.error('Could not load your booking details.', 'Booking');
      },
    });
  }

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

  sessionDate(value: string | null): string {
    return this.dates.formatDate(value);
  }

  sessionTime(value: string | null): string {
    return this.dates.formatTime(value);
  }

  retryPayment(): void {
    const booking = this.booking();

    if (!booking || !this.canRetryPayment) {
      return;
    }

    this.isRetryingPayment.set(true);

    this.paymentService.createCheckout(booking.bookingId).subscribe({
      next: (payment) => {
        sessionStorage.setItem('paymentBookingId', booking.bookingId.toString());

        window.location.href = payment.checkoutUrl;
      },
      error: (error) => {
        console.error('Failed to retry payment', error);
        this.isRetryingPayment.set(false);

        this.feedback.error('Could not restart the payment process. Please try again.', 'Payment');
      },
    });
  }

  private async generateQrCodes(booking: BookingDetailsResponse): Promise<void> {
    try {
      const codes: Record<number, string> = {};

      for (const item of booking.items) {
        codes[item.bookingItemId] = await QRCode.toDataURL(this.getQrValue(booking, item), {
          width: 180,
          margin: 1,
        });
      }

      this.qrCodes.set(codes);
    } catch (error) {
      console.error('Failed to generate QR codes', error);
      this.feedback.error('Could not generate the booking QR code.', 'Booking');
    }
  }

  private getQrValue(booking: BookingDetailsResponse, item: BookingItemDetailsResponse): string {
    return `BOOKING:${booking.bookingReference}|ITEM:${item.bookingItemId}|EVENT:${item.eventId}`;
  }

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
