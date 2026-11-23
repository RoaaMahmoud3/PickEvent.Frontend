import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { BasketItemComponent } from '../../components/basket-item/basket-item.component';
import { BasketService } from '../../services/basket.service';
import { BookingService } from '../../../booking/services/booking.service';
import { PaymentService } from '../../../payment/services/payment.service';

@Component({
  selector: 'app-basket-page',
  standalone: true,
  imports: [BasketItemComponent, RouterLink, SkeletonComponent, ErrorStateComponent],
  templateUrl: './basket-page.component.html',
  styleUrl: './basket-page.component.css',
})
export class BasketPageComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly basketService = inject(BasketService);
  private readonly bookingService = inject(BookingService);
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly isCheckingOut = signal(false);

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadBasket();
  }

  // ========================================
  // LOAD BASKET
  // ========================================

  loadBasket(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.basketService
      .getBasket()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isLoading.set(false);
        },

        error: (error) => {
          console.error('Failed to load basket', error);

          this.isLoading.set(false);
          this.errorMessage.set('Could not load your basket. Please try again.');
        },
      });
  }

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  updateQuantity(itemId: string, quantity: number): void {
    this.basketService
      .updateItemQuantity(itemId, quantity)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error) => {
          console.error('Failed to update basket item', error);

          this.feedback.error('Could not update the quantity.', 'Basket');
        },
      });
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  removeItem(itemId: string): void {
    this.basketService
      .removeItem(itemId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.feedback.remove('Item removed from your basket', 'Basket');
        },

        error: (error) => {
          console.error('Failed to remove basket item', error);

          this.feedback.error('Could not remove this item from your basket.', 'Basket');
        },
      });
  }

  // ========================================
  // CLEAR BASKET
  // ========================================

  clearBasket(): void {
    this.basketService
      .clearBasket()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.feedback.success('Your basket has been cleared', 'Basket');
        },

        error: (error) => {
          console.error('Failed to clear basket', error);

          this.feedback.error('Could not clear your basket.', 'Basket');
        },
      });
  }

  // ========================================
  // CHECKOUT
  // ========================================

  proceedToCheckout(): void {
    if (this.itemCount === 0 || this.hasUnavailableItems || this.isCheckingOut()) {
      return;
    }

    this.isCheckingOut.set(true);

    this.bookingService.createBooking().subscribe({
      next: (booking) => {
        this.basketService.loadBasket();

        if (booking.totalPrice === 0) {
          this.isCheckingOut.set(false);
          this.router.navigate(['/bookings', booking.bookingId]);
          return;
        }

        this.paymentService.createCheckout(booking.bookingId).subscribe({
          next: (payment) => {
            sessionStorage.setItem('paymentBookingId', booking.bookingId.toString());

            window.location.href = payment.checkoutUrl;
          },

          error: (error) => {
            console.error('Failed to create payment checkout', error);

            this.isCheckingOut.set(false);

            this.feedback.error(
              'Could not start the payment process. Please try again.',
              'Payment',
            );
          },
        });
      },

      error: (error) => {
        console.error('Failed to create booking', error);

        this.isCheckingOut.set(false);

        this.feedback.error('Could not create your booking. Please try again.', 'Booking');
      },
    });
  }

  // ========================================
  // BASKET DATA
  // ========================================

  get basketItems() {
    return this.basketService.basket()?.items ?? [];
  }

  get itemCount(): number {
    return this.basketService.basket()?.itemCount ?? 0;
  }

  get totalQuantity(): number {
    return this.basketService.basket()?.totalQuantity ?? 0;
  }

  get totalPrice(): number {
    return this.basketService.basket()?.totalPrice ?? 0;
  }

  get hasUnavailableItems(): boolean {
    return this.basketItems.some((item) => !item.isAvailable);
  }
}
