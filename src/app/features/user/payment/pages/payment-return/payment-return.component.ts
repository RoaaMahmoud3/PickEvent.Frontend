import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from '@openng/ngx-toastr';

import { PaymentService } from '../../services/payment.service';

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
  private readonly toastrService = inject(ToastrService);

  ngOnInit(): void {
    const storedBookingId = sessionStorage.getItem('paymentBookingId');

    if (!storedBookingId) {
      this.router.navigate(['/bookings']);
      return;
    }

    const bookingId = Number(storedBookingId);

    this.paymentService.getPaymentStatus(bookingId).subscribe({
      next: (payment) => {
        sessionStorage.removeItem('paymentBookingId');

        const paymentStatus = payment.paymentStatus?.toLowerCase();
        const bookingStatus = payment.bookingStatus.toLowerCase();

        if (paymentStatus === 'paid' && bookingStatus === 'confirmed') {
          this.toastrService.success('Payment completed successfully.', 'Payment');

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

        this.toastrService.warning('Your payment was not completed successfully.', 'Payment');

        this.router.navigate(['/bookings', bookingId]);
      },

      error: (error) => {
        console.error('Failed to check payment status', error);

        this.toastrService.error('Could not verify your payment status.', 'Payment');

        this.router.navigate(['/bookings', bookingId]);
      },
    });
  }
}
