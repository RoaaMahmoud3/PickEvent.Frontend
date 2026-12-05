import { NgClass } from '@angular/common';

import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  untracked,
} from '@angular/core';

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

import { AuthService } from '../../../../auth/services/auth.service';

import { BookingService } from '../../services/booking.service';
import { BookingDisplayService } from '../../services/booking-display.service';

import { PaymentService } from '../../../payment/services/payment.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { CalendarSelectionService } from '../../../calendar/services/calendar-selection.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

@Component({
  selector: 'app-booking-details-page',
  standalone: true,
  imports: [
    NgClass,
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
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly route = inject(ActivatedRoute);

  private readonly destroyRef = inject(DestroyRef);

  private readonly authService = inject(AuthService);

  private readonly bookingService = inject(BookingService);

  private readonly paymentService = inject(PaymentService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly display = inject(BookingDisplayService);

  readonly calendar = inject(CalendarSelectionService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private initialized = false;

  private destroyed = false;

  // ========================================
  // BOOKING STATE
  // ========================================

  readonly booking = signal<BookingDetailsResponse | null>(null);

  readonly qrCodes = signal<Record<number, string>>({});

  readonly isLoading = signal(true);

  readonly loadError = signal<TranslationKey | null>(null);

  readonly hasInvalidBookingId = signal(false);

  readonly isRetryingPayment = signal(false);

  private readonly loadedLanguageVersion = signal<number | null>(null);

  readonly isLanguageCurrent = computed(
    () => this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  // ========================================
  // STATUS DISPLAY
  // ========================================

  readonly bookingStatusClass = computed(() => getBookingStatusClass(this.booking()?.status));

  readonly paymentStatusClass = computed(() =>
    getPaymentStatusClass(this.booking()?.paymentStatus),
  );

  readonly isConfirmed = computed(() => this.booking()?.status.toLowerCase() === 'confirmed');

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private bookingId: number | null = null;

  private bookingRequest?: Subscription;

  private requestVersion = 0;

  private requestedLanguageVersion: number | null = null;

  // Separate route identity from language
  // and GET request versions.

  private bookingIdentityVersion = 0;

  // ========================================
  // QR GENERATION STATE
  // ========================================

  private qrGenerationVersion = 0;

  private activeQrSignature: string | null = null;

  private completedQrSignature: string | null = null;

  // ========================================
  // PAYMENT ELIGIBILITY
  // ========================================

  readonly canRetryPayment = computed(() => {
    const booking = this.booking();

    if (!booking) {
      return false;
    }

    const paymentStatus = booking.paymentStatus?.toLowerCase();

    return (
      this.isLanguageCurrent() &&
      !this.isLoading() &&
      !this.loadError() &&
      booking.status.toLowerCase() === 'pending' &&
      booking.totalPrice > 0 &&
      (!paymentStatus || paymentStatus === 'pending' || paymentStatus === 'failed')
    );
  });

  // ========================================
  // LANGUAGE EFFECT
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (
          !this.initialized ||
          !this.isSameSession() ||
          this.bookingId === null ||
          version === this.requestedLanguageVersion
        ) {
          return;
        }

        // Refresh localized details only.
        // Do not restart payment or clear QR
        // codes just because language changes.
        this.loadBooking(this.bookingId);
      });
    });
  }

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.initialized = true;

    this.calendar.refresh();

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (!this.isSameSession()) {
        return;
      }

      const rawId = params.get('bookingId');

      const parsedId = rawId === null || rawId.trim() === '' ? NaN : Number(rawId);

      if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
        this.handleInvalidBookingId();

        return;
      }

      // Angular may reuse this component
      // for a different booking ID.
      if (this.bookingId !== parsedId) {
        this.resetBookingIdentity();

        this.bookingId = parsedId;
      }

      this.loadBooking(parsedId);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    this.invalidateCurrentRequest();

    this.invalidateQrGeneration();

    this.bookingIdentityVersion++;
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
  // BOOKING IDENTITY
  // ========================================

  private resetBookingIdentity(): void {
    this.bookingIdentityVersion++;

    this.invalidateCurrentRequest();

    this.invalidateQrGeneration();

    this.booking.set(null);

    this.loadedLanguageVersion.set(null);

    this.isRetryingPayment.set(false);

    this.loadError.set(null);

    this.hasInvalidBookingId.set(false);

    this.requestedLanguageVersion = null;
  }

  private handleInvalidBookingId(): void {
    this.resetBookingIdentity();

    this.bookingId = null;

    this.isLoading.set(false);

    this.hasInvalidBookingId.set(true);

    this.loadError.set('booking.invalidLink');
  }

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private invalidateCurrentRequest(): void {
    this.requestVersion++;

    this.bookingRequest?.unsubscribe();

    this.bookingRequest = undefined;
  }

  private isCurrentRequest(
    requestVersion: number,
    bookingId: number,
    languageVersion: number,
  ): boolean {
    return (
      this.isSameSession() &&
      requestVersion === this.requestVersion &&
      bookingId === this.bookingId &&
      languageVersion === this.languageService.languageVersion()
    );
  }

  // ========================================
  // LOAD BOOKING DETAILS
  // ========================================

  loadBooking(bookingId: number): void {
    if (!this.isSameSession() || bookingId !== this.bookingId) {
      return;
    }

    this.invalidateCurrentRequest();

    const requestVersion = this.requestVersion;

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.loadError.set(null);

    this.hasInvalidBookingId.set(false);

    this.isLoading.set(true);

    // Preserve the existing booking identity
    // and QR state while localized data loads.

    const isCurrent = (): boolean =>
      this.isCurrentRequest(requestVersion, bookingId, languageVersion);

    this.bookingRequest = this.bookingService
      .getBookingById(bookingId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          if (response.bookingId !== bookingId) {
            this.handleLoadError('booking.detailsError');

            return;
          }

          this.booking.set(response);

          this.loadedLanguageVersion.set(languageVersion);

          this.isLoading.set(false);

          this.loadError.set(null);

          // Generate QR codes only when their
          // actual payload has changed.
          this.syncQrCodes(response);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load booking:', error);

          if (error?.status === 404) {
            this.handleLoadError('booking.notFound');
          } else if (error?.status === 403) {
            this.handleLoadError('booking.accessDenied');
          } else {
            this.handleLoadError('booking.detailsError');
          }
        },
      });
  }

  // ========================================
  // LOAD ERROR
  // ========================================

  private handleLoadError(key: TranslationKey): void {
    this.booking.set(null);

    this.loadedLanguageVersion.set(null);

    this.invalidateQrGeneration();

    this.isLoading.set(false);

    this.loadError.set(key);

    this.feedback.error(this.translation.t(key), this.translation.t('booking.booking'));
  }

  // ========================================
  // RETRY LOADING
  // ========================================

  retryLoad(): void {
    if (this.bookingId === null || this.isLoading() || !this.isSameSession()) {
      return;
    }

    this.loadBooking(this.bookingId);
  }

  // ========================================
  // CALENDAR ELIGIBILITY
  // ========================================

  canAdd(item: BookingItemDetailsResponse): boolean {
    const booking = this.booking();

    return (
      this.isSameSession() &&
      this.isLanguageCurrent() &&
      !this.isLoading() &&
      !this.loadError() &&
      booking?.status.toLowerCase() === 'confirmed' &&
      booking.items.some((currentItem) => currentItem.bookingItemId === item.bookingItemId)
    );
  }

  isAdded(item: BookingItemDetailsResponse): boolean {
    const booking = this.booking();

    return booking ? this.calendar.isSaved(booking.bookingId, item.bookingItemId) : false;
  }

  // ========================================
  // CALENDAR ACTIONS
  // ========================================

  toggleCalendar(item: BookingItemDetailsResponse): void {
    const booking = this.booking();

    if (!booking || !this.canAdd(item)) {
      return;
    }

    const wasAdded = this.isAdded(item);

    const success = wasAdded
      ? this.calendar.remove(booking.bookingId, item.bookingItemId)
      : this.calendar.add(booking.bookingId, item.bookingItemId);

    const title = this.translation.t('nav.calendar');

    if (!success) {
      this.feedback.error(this.translation.t('booking.calendar.updateError'), title);

      return;
    }

    this.feedback.success(
      this.translation.t(wasAdded ? 'booking.calendar.removed' : 'booking.calendar.added'),
      title,
    );
  }

  // ========================================
  // PAYMENT RETRY
  // ========================================

  retryPayment(): void {
    const booking = this.booking();

    if (!booking || !this.isSameSession() || !this.canRetryPayment() || this.isRetryingPayment()) {
      return;
    }

    const bookingId = booking.bookingId;

    const identityVersion = this.bookingIdentityVersion;

    this.isRetryingPayment.set(true);

    // Payment mutation is independent of
    // the language and details GET requests.

    const isCurrentPayment = (): boolean =>
      this.isSameSession() &&
      bookingId === this.bookingId &&
      identityVersion === this.bookingIdentityVersion;

    this.paymentService.createCheckout(bookingId).subscribe({
      next: (payment) => {
        if (!isCurrentPayment()) {
          return;
        }

        sessionStorage.setItem('paymentBookingId', bookingId.toString());

        window.location.href = payment.checkoutUrl;
      },

      error: (error) => {
        if (!isCurrentPayment()) {
          return;
        }

        console.error('Failed to retry payment:', error);

        this.isRetryingPayment.set(false);

        this.feedback.error(
          this.translation.t('booking.retryPaymentError'),
          this.translation.t('booking.payment'),
        );
      },
    });
  }

  // ========================================
  // QR PAYLOAD
  // ========================================

  private getQrValue(booking: BookingDetailsResponse, item: BookingItemDetailsResponse): string {
    // Never localize identifiers or change
    // the original ticket payload format.

    return `BOOKING:${booking.bookingReference}|ITEM:${item.bookingItemId}|EVENT:${item.eventId}`;
  }

  // ========================================
  // QR SIGNATURE
  // ========================================

  private getQrSignature(booking: BookingDetailsResponse): string {
    const payloads = booking.items.map((item) => this.getQrValue(booking, item)).sort();

    return JSON.stringify({
      bookingId: booking.bookingId,
      payloads,
    });
  }

  // ========================================
  // INVALIDATE QR GENERATION
  // ========================================

  private invalidateQrGeneration(): void {
    this.qrGenerationVersion++;

    this.activeQrSignature = null;

    this.completedQrSignature = null;

    this.qrCodes.set({});
  }

  // ========================================
  // SYNCHRONIZE QR CODES
  // ========================================

  private syncQrCodes(booking: BookingDetailsResponse): void {
    if (booking.status.toLowerCase() !== 'confirmed') {
      this.invalidateQrGeneration();

      return;
    }

    const signature = this.getQrSignature(booking);

    // Reuse completed QR codes.
    if (signature === this.completedQrSignature) {
      return;
    }

    // Do not start another generation
    // for the same unchanged payload.
    if (signature === this.activeQrSignature) {
      return;
    }

    this.invalidateQrGeneration();

    this.activeQrSignature = signature;

    const generationVersion = this.qrGenerationVersion;

    void this.generateQrCodes(booking, signature, generationVersion);
  }

  // ========================================
  // QR REQUEST VALIDATION
  // ========================================

  private isCurrentQrGeneration(
    bookingId: number,
    generationVersion: number,
    signature: string,
  ): boolean {
    return (
      this.isSameSession() &&
      bookingId === this.bookingId &&
      generationVersion === this.qrGenerationVersion &&
      signature === this.activeQrSignature &&
      this.booking()?.status.toLowerCase() === 'confirmed'
    );
  }

  // ========================================
  // GENERATE QR CODES
  // ========================================

  private async generateQrCodes(
    booking: BookingDetailsResponse,
    signature: string,
    generationVersion: number,
  ): Promise<void> {
    const isCurrent = (): boolean =>
      this.isCurrentQrGeneration(booking.bookingId, generationVersion, signature);

    try {
      const codes: Record<number, string> = {};

      for (const item of booking.items) {
        if (!isCurrent()) {
          return;
        }

        codes[item.bookingItemId] = await QRCode.toDataURL(this.getQrValue(booking, item), {
          width: 180,
          margin: 1,
        });
      }

      if (!isCurrent()) {
        return;
      }

      this.qrCodes.set(codes);

      this.completedQrSignature = signature;

      this.activeQrSignature = null;
    } catch (error) {
      if (!isCurrent()) {
        return;
      }

      console.error('Failed to generate QR codes:', error);

      this.activeQrSignature = null;

      this.feedback.error(
        this.translation.t('booking.qrError'),
        this.translation.t('booking.booking'),
      );
    }
  }
}
