import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Router, RouterLink } from '@angular/router';

import { Observable, Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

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
export class BasketPageComponent implements OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly basketService = inject(BasketService);

  private readonly bookingService = inject(BookingService);

  private readonly paymentService = inject(PaymentService);

  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private destroyed = false;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(true);

  readonly hasError = signal(false);

  readonly isCheckingOut = signal(false);

  readonly isMutating = signal(false);

  readonly isBasketLanguageCurrent = computed(
    () => this.basketService.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  readonly controlsDisabled = computed(
    () =>
      this.isLoading() ||
      this.hasError() ||
      this.isMutating() ||
      this.isCheckingOut() ||
      !this.isBasketLanguageCurrent(),
  );

  // ========================================
  // BASKET DATA
  // ========================================

  readonly basketItems = computed(() => this.basketService.basket()?.items ?? []);

  readonly itemCount = computed(() => this.basketService.basket()?.itemCount ?? 0);

  readonly totalQuantity = computed(() => this.basketService.basket()?.totalQuantity ?? 0);

  readonly totalPrice = computed(() => this.basketService.basket()?.totalPrice ?? 0);

  readonly displayTotalPrice = computed(() =>
    this.localeFormat.formatCurrency(this.totalPrice(), 'EGP'),
  );

  readonly hasUnavailableItems = computed(() =>
    this.basketItems().some((item) => !item.isAvailable),
  );

  // ========================================
  // REQUEST STATE
  // ========================================

  private requestId = 0;

  private basketSubscription?: Subscription;

  private requestedLanguageVersion: number | null = null;

  // ========================================
  // LIFECYCLE & LANGUAGE
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (this.destroyed || version === this.requestedLanguageVersion) {
          return;
        }

        this.loadBasket();
      });
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    this.cancelBasketRequest();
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
  // REQUEST MANAGEMENT
  // ========================================

  private cancelBasketRequest(): void {
    this.requestId++;

    this.basketSubscription?.unsubscribe();

    this.basketSubscription = undefined;
  }

  private isCurrentRequest(requestId: number, languageVersion: number): boolean {
    return (
      this.isSameSession() &&
      requestId === this.requestId &&
      languageVersion === this.languageService.languageVersion()
    );
  }

  // ========================================
  // LOAD BASKET
  // ========================================

  loadBasket(): void {
    if (!this.isSameSession()) {
      this.isLoading.set(false);
      return;
    }

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.cancelBasketRequest();

    this.isLoading.set(true);
    this.hasError.set(false);

    // Refresh after the current mutation finishes.
    if (this.isMutating() || this.isCheckingOut()) {
      return;
    }

    const requestId = this.requestId;

    this.basketSubscription = this.basketService
      .getBasket()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (!this.isCurrentRequest(requestId, languageVersion)) {
            return;
          }

          this.isLoading.set(false);
          this.hasError.set(false);
        },

        error: (error) => {
          if (!this.isCurrentRequest(requestId, languageVersion)) {
            return;
          }

          console.error('Failed to load basket:', error);

          this.isLoading.set(false);
          this.hasError.set(true);
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (!this.isLoading() && !this.isMutating() && !this.isCheckingOut()) {
      this.loadBasket();
    }
  }

  // ========================================
  // BASKET MUTATION MANAGEMENT
  // ========================================

  private runMutation<T>(
    request: Observable<T>,
    errorKey: TranslationKey,
    successKey?: TranslationKey,
    feedbackType: 'success' | 'remove' = 'success',
  ): void {
    if (!this.isSameSession() || this.controlsDisabled()) {
      return;
    }

    this.cancelBasketRequest();

    this.isMutating.set(true);

    // Do not cancel business mutations
    // because the language changes.
    request.subscribe({
      next: () => {
        if (!this.isSameSession()) {
          return;
        }

        this.isMutating.set(false);

        if (successKey) {
          const message = this.translation.t(successKey);

          const title = this.translation.t('nav.basket');

          if (feedbackType === 'remove') {
            this.feedback.remove(message, title);
          } else {
            this.feedback.success(message, title);
          }
        }

        this.loadBasket();
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Basket mutation failed:', error);

        this.isMutating.set(false);

        this.feedback.error(this.translation.t(errorKey), this.translation.t('nav.basket'));

        this.loadBasket();
      },
    });
  }

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  updateQuantity(itemId: string, quantity: number): void {
    const item = this.basketItems().find((currentItem) => currentItem.itemId === itemId);

    if (
      !item ||
      !item.isAvailable ||
      !Number.isSafeInteger(quantity) ||
      quantity < item.minimumQuantity ||
      quantity > item.maximumQuantity ||
      quantity === item.quantity
    ) {
      return;
    }

    if (!this.isSameSession() || this.controlsDisabled()) {
      return;
    }

    const category = item.visitorConfirmationCategory ?? null;

    if (quantity > item.quantity && category) {
      const packageName = item.ticketPackage?.displayName || item.ticketPackage?.name || category;
      const displayCategory =
        item.ticketPackage?.name?.trim() === category ? packageName : category;

      if (
        !window.confirm(
          this.translation.t('eventDetails.confirmVisitorCategory', {
            package: packageName,
            category: displayCategory,
            count: this.localeFormat.formatNumber(quantity),
          }),
        )
      ) {
        return;
      }
    }

    this.runMutation(
      this.basketService.updateItemQuantity(
        itemId,
        quantity,
        quantity > item.quantity ? category : null,
      ),
      'basket.quantityError',
    );
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  removeItem(itemId: string): void {
    const exists = this.basketItems().some((item) => item.itemId === itemId);

    if (!exists) {
      return;
    }

    this.runMutation(
      this.basketService.removeItem(itemId),
      'basket.removeError',
      'basket.itemRemoved',
      'remove',
    );
  }

  // ========================================
  // CLEAR BASKET
  // ========================================

  clearBasket(): void {
    if (this.itemCount() === 0) {
      return;
    }

    this.runMutation(this.basketService.clearBasket(), 'basket.clearError', 'basket.cleared');
  }

  // ========================================
  // CHECKOUT
  // ========================================

  proceedToCheckout(): void {
    if (
      !this.isSameSession() ||
      this.controlsDisabled() ||
      this.itemCount() === 0 ||
      this.hasUnavailableItems()
    ) {
      return;
    }

    this.isCheckingOut.set(true);

    this.cancelBasketRequest();

    // Language changes must never repeat this POST.
    this.bookingService.createBooking().subscribe({
      next: (booking) => {
        if (!this.isSameSession()) {
          return;
        }

        this.basketService.loadBasket();

        // Free booking.
        if (booking.totalPrice === 0) {
          this.router.navigate(['/bookings', booking.bookingId]);

          return;
        }

        // Paid booking.
        this.startPayment(booking.bookingId);
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to create booking:', error);

        this.isCheckingOut.set(false);

        this.feedback.error(
          this.translation.t('basket.bookingError'),
          this.translation.t('basket.bookingTitle'),
        );

        this.loadBasket();
      },
    });
  }

  // ========================================
  // PAYMENT
  // ========================================

  private startPayment(bookingId: number): void {
    if (!this.isSameSession()) {
      return;
    }

    this.paymentService.createCheckout(bookingId).subscribe({
      next: (payment) => {
        if (!this.isSameSession()) {
          return;
        }

        sessionStorage.setItem('paymentBookingId', bookingId.toString());

        window.location.href = payment.checkoutUrl;
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to create payment checkout:', error);

        this.feedback.error(
          this.translation.t('basket.paymentError'),
          this.translation.t('basket.paymentTitle'),
        );

        // Booking already exists.
        // Continue from its details page.
        this.router.navigate(['/bookings', bookingId]);
      },
    });
  }
}
