import { Component, DestroyRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { exhaustMap, takeWhile, timer } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';
import { BookingService } from '../../../booking/services/booking.service';
import { PaymentService } from '../../services/payment.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';

import type { PaymentStatusResponse } from '../../models/payment.model';

type PaymentReturnState = 'checking' | 'success';

@Component({
  selector: 'app-payment-return',
  standalone: true,
  imports: [],
  templateUrl: './payment-return.component.html',
  styleUrl: './payment-return.component.css',
})
export class PaymentReturnComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly paymentService = inject(PaymentService);
  private readonly bookingService = inject(BookingService);
  private readonly router = inject(Router);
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
  // PAYMENT STATE
  // ========================================

  readonly state = signal<PaymentReturnState>('checking');

  private readonly maxAttempts = 8;
  private attempts = 0;
  private redirectTimeout?: ReturnType<typeof setTimeout>;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    const storedBookingId = sessionStorage.getItem('paymentBookingId');
    const bookingId = Number(storedBookingId);

    if (!storedBookingId || !Number.isSafeInteger(bookingId) || bookingId <= 0) {
      sessionStorage.removeItem('paymentBookingId');
      this.router.navigate(['/bookings']);
      return;
    }

    if (!this.isSameSession()) {
      return;
    }

    this.verifyPayment(bookingId);
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    if (this.redirectTimeout !== undefined) {
      clearTimeout(this.redirectTimeout);
      this.redirectTimeout = undefined;
    }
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
  // PAYMENT STATUS HELPERS
  // ========================================

  private isSuccessful(payment: PaymentStatusResponse): boolean {
    return (
      payment.paymentStatus?.toLowerCase() === 'paid' &&
      payment.bookingStatus.toLowerCase() === 'confirmed'
    );
  }

  private isFinalFailure(payment: PaymentStatusResponse): boolean {
    const paymentStatus = payment.paymentStatus?.toLowerCase();
    const bookingStatus = payment.bookingStatus.toLowerCase();

    return paymentStatus === 'failed' || paymentStatus === 'expired' || bookingStatus === 'expired';
  }

  // ========================================
  // PAYMENT VERIFICATION
  // ========================================

  private verifyPayment(bookingId: number): void {
    this.attempts = 0;

    timer(0, 1000)
      .pipe(
        takeWhile(() => this.isSameSession()),

        // Never cancel an active verification because another timer tick occurs.
        exhaustMap(() => this.paymentService.getPaymentStatus(bookingId)),

        takeWhile((payment) => {
          this.attempts++;

          return (
            this.isSameSession() &&
            !this.isSuccessful(payment) &&
            !this.isFinalFailure(payment) &&
            this.attempts < this.maxAttempts
          );
        }, true),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (payment) => {
          if (!this.isSameSession()) {
            return;
          }

          this.handlePaymentStatus(payment, bookingId);
        },

        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          console.error('Failed to check payment status:', error);

          this.clearStoredBookingId(bookingId);

          this.feedback.error(
            this.translation.t('payment.verificationError'),
            this.translation.t('basket.paymentTitle'),
          );

          this.router.navigate(['/bookings', bookingId]);
        },
      });
  }

  // ========================================
  // PAYMENT RESULT
  // ========================================

  private handlePaymentStatus(payment: PaymentStatusResponse, bookingId: number): void {
    if (this.isSuccessful(payment)) {
      this.handleSuccessfulPayment(payment, bookingId);
      return;
    }

    if (this.isFinalFailure(payment)) {
      this.clearStoredBookingId(bookingId);

      this.feedback.warning(
        this.translation.t('payment.failed'),
        this.translation.t('basket.paymentTitle'),
      );

      this.router.navigate(['/bookings', bookingId]);
      return;
    }

    if (this.attempts >= this.maxAttempts) {
      this.clearStoredBookingId(bookingId);

      this.feedback.warning(
        this.translation.t('payment.pending'),
        this.translation.t('basket.paymentTitle'),
      );

      this.router.navigate(['/bookings', bookingId]);
    }
  }

  // ========================================
  // SUCCESSFUL PAYMENT
  // ========================================

  private handleSuccessfulPayment(payment: PaymentStatusResponse, bookingId: number): void {
    this.clearStoredBookingId(bookingId);
    this.state.set('success');

    // Reconcile only a checkout associated with a planner draft.
    // A cleanup failure must never invalidate a successful payment.
    this.refreshPlannerBooking(bookingId);

    this.feedback.success(
      this.translation.t('payment.completed'),
      this.translation.t('basket.paymentTitle'),
    );

    // Preserve the existing success navigation.
    this.redirectTimeout = setTimeout(() => {
      this.redirectTimeout = undefined;

      if (!this.isSameSession()) {
        return;
      }

      this.router.navigate(['/basket'], {
        state: {
          paymentSuccess: true,
          bookingReference: payment.bookingReference,
        },
      });
    }, 5000);
  }

  // ========================================
  // PLANNER RECONCILIATION
  // ========================================

  private refreshPlannerBooking(bookingId: number): void {
    if (!this.isSameSession()) {
      return;
    }

    this.bookingService
      .refreshPlannerBooking(bookingId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          // The confirmed booking remains valid.
          // Opening its details later can retry draft reconciliation.
          console.error('Failed to reconcile planner checkout:', error);
        },
      });
  }

  // ========================================
  // SESSION STORAGE
  // ========================================

  private clearStoredBookingId(bookingId: number): void {
    const storedBookingId = sessionStorage.getItem('paymentBookingId');

    if (storedBookingId === bookingId.toString()) {
      sessionStorage.removeItem('paymentBookingId');
    }
  }
}
