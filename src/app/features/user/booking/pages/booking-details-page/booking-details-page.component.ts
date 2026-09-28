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

  booking = signal<BookingDetailsResponse | null>(null);
  qrCodes = signal<Record<number, string>>({});

  isRetryingPayment = signal(false);

  ngOnInit(): void {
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
          this.generateQrCodes(response);
        } else {
          this.qrCodes.set({});
        }
      },

      error: (error) => {
        console.error('Failed to load booking details', error);

        this.feedback.error('Could not load your booking details.', 'Booking');
      },
    });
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

        this.feedback.error(
          'Could not restart the payment process. Please try again.',
          'Payment',
        );
      },
    });
  }

  private async generateQrCodes(booking: BookingDetailsResponse): Promise<void> {
    try {
      const codes: Record<number, string> = {};

      for (const item of booking.items) {
        const value = this.getQrValue(booking, item);

        codes[item.bookingItemId] = await QRCode.toDataURL(value, {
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
