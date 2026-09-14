import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ToastrService } from '@openng/ngx-toastr';

import { BasketItemComponent } from '../../components/basket-item/basket-item.component';
import { BasketService } from '../../services/basket.service';
import { BookingService } from '../../../booking/services/booking.service';
import { PaymentService } from '../../../payment/services/payment.service';

@Component({
  selector: 'app-basket-page',
  standalone: true,
  imports: [BasketItemComponent, RouterLink],
  templateUrl: './basket-page.component.html',
  styleUrl: './basket-page.component.css',
})
export class BasketPageComponent implements OnInit {
  private readonly basketService = inject(BasketService);
  private readonly bookingService = inject(BookingService);
  private readonly paymentService = inject(PaymentService);
  private readonly router = inject(Router);
  private readonly toastrService = inject(ToastrService);

  isCheckingOut = signal(false);

  ngOnInit(): void {
    this.loadBasket();
  }

  loadBasket(): void {
    this.basketService.getBasket().subscribe({
      error: (error) => {
        console.error('Failed to load basket', error);

        this.toastrService.error('Could not load your basket.', 'Basket');
      },
    });
  }

  updateQuantity(itemId: string, quantity: number): void {
    this.basketService.updateItemQuantity(itemId, quantity).subscribe({
      error: (error) => {
        console.error('Failed to update basket item', error);

        this.toastrService.error('Could not update the quantity.', 'Basket');
      },
    });
  }

  removeItem(itemId: string): void {
    this.basketService.removeItem(itemId).subscribe({
      next: () => {
        this.toastrService.success('Item removed from your basket', 'Basket');
      },

      error: (error) => {
        console.error('Failed to remove basket item', error);

        this.toastrService.error('Could not remove this item from your basket.', 'Basket');
      },
    });
  }

  clearBasket(): void {
    this.basketService.clearBasket().subscribe({
      next: () => {
        this.toastrService.success('Your basket has been cleared', 'Basket');
      },

      error: (error) => {
        console.error('Failed to clear basket', error);

        this.toastrService.error('Could not clear your basket.', 'Basket');
      },
    });
  }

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

            this.toastrService.error(
              'Could not start the payment process. Please try again.',
              'Payment',
            );
          },
        });
      },

      error: (error) => {
        console.error('Failed to create booking', error);

        this.isCheckingOut.set(false);

        this.toastrService.error('Could not create your booking. Please try again.', 'Booking');
      },
    });
  }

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
