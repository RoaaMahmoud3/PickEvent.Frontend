import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { timer, switchMap, takeWhile } from 'rxjs';

import { PaymentService } from '../../services/payment.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

@Component({
  selector: 'app-payment-return',
  standalone: true,
  imports: [],
  templateUrl: './payment-return.component.html',
  styleUrl: './payment-return.component.css',
})
export class PaymentReturnComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);

  ngOnInit(): void {
    const storedBookingId = sessionStorage.getItem('paymentBookingId');

    if (!storedBookingId) {
      this.router.navigate(['/bookings']);
      return;
    }

    const bookingId = Number(storedBookingId);
    let attempts = 0;
    const maxAttempts = 8;

    timer(0, 1000)
      .pipe(
        switchMap(() => this.paymentService.getPaymentStatus(bookingId)),
        takeWhile((payment) => {
          attempts++;

          const paymentStatus = payment.paymentStatus?.toLowerCase();
          const bookingStatus = payment.bookingStatus.toLowerCase();

          const isSuccessful = paymentStatus === 'paid' && bookingStatus === 'confirmed';

          const isFinalFailure =
            paymentStatus === 'failed' ||
            paymentStatus === 'expired' ||
            bookingStatus === 'expired';

          return !isSuccessful && !isFinalFailure && attempts < maxAttempts;
        }, true),
      )
      .subscribe({
        next: (payment) => {
          const paymentStatus = payment.paymentStatus?.toLowerCase();
          const bookingStatus = payment.bookingStatus.toLowerCase();

          if (paymentStatus === 'paid' && bookingStatus === 'confirmed') {
            sessionStorage.removeItem('paymentBookingId');

            this.feedback.success('Payment completed successfully.', 'Payment');

            setTimeout(() => {
              this.router.navigate(['/basket'], {
                state: {
                  paymentSuccess: true,
                  bookingReference: payment.bookingReference,
                },
              });
            }, 5000);

            return;
          }

          if (
            paymentStatus === 'failed' ||
            paymentStatus === 'expired' ||
            bookingStatus === 'expired'
          ) {
            sessionStorage.removeItem('paymentBookingId');

            this.feedback.warning('Your payment was not completed successfully.', 'Payment');

            this.router.navigate(['/bookings', bookingId]);
            return;
          }

          if (attempts >= maxAttempts) {
            sessionStorage.removeItem('paymentBookingId');

            this.feedback.warning(
              'Payment is still being confirmed. Please check your booking shortly.',
              'Payment',
            );

            this.router.navigate(['/bookings', bookingId]);
          }
        },

        error: (error) => {
          console.error('Failed to check payment status', error);

          sessionStorage.removeItem('paymentBookingId');

          this.feedback.error('Could not verify your payment status.', 'Payment');

          this.router.navigate(['/bookings', bookingId]);
        },
      });
  }
}
