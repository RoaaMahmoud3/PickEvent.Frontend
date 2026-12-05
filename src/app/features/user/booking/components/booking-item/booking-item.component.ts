import { NgClass } from '@angular/common';

import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RouterLink } from '@angular/router';

import { Subscription } from 'rxjs';

import { LucideCalendarDays, LucideCreditCard, LucideTickets } from '@lucide/angular';

import {
  getBookingStatusClass,
  getPaymentStatusClass,
} from '../../../../../shared/helpers/status-class.helper';

import {
  BookingDetailsResponse,
  BookingItemDetailsResponse,
  BookingListItemResponse,
} from '../../models/booking.model';

import { AuthService } from '../../../../auth/services/auth.service';

import { BookingService } from '../../services/booking.service';
import { BookingDisplayService } from '../../services/booking-display.service';

import { CalendarSelectionService } from '../../../calendar/services/calendar-selection.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';

@Component({
  selector: 'app-booking-item',
  standalone: true,
  imports: [NgClass, RouterLink, LucideCalendarDays, LucideTickets, LucideCreditCard],
  templateUrl: './booking-item.component.html',
  styleUrl: './booking-item.component.css',
})
export class BookingItemComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly bookingService = inject(BookingService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly languageService = inject(LanguageService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly display = inject(BookingDisplayService);

  readonly calendar = inject(CalendarSelectionService);

  // ========================================
  // INPUT
  // ========================================

  readonly booking = input.required<BookingListItemResponse>();

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private destroyed = false;

  // ========================================
  // STATUS DISPLAY
  // ========================================

  readonly bookingStatusClass = computed(() => getBookingStatusClass(this.booking().status));

  readonly paymentStatusClass = computed(() => getPaymentStatusClass(this.booking().paymentStatus));

  readonly isConfirmed = computed(() => this.booking().status.toLowerCase() === 'confirmed');

  // ========================================
  // CALENDAR PANEL STATE
  // ========================================

  readonly isExpanded = signal(false);

  readonly isLoadingCalendar = signal(false);

  readonly calendarError = signal(false);

  readonly details = signal<BookingDetailsResponse | null>(null);

  private readonly loadedLanguageVersion = signal<number | null>(null);

  readonly hasCurrentDetails = computed(
    () =>
      this.details()?.bookingId === this.booking().bookingId &&
      this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private requestId = 0;

  private detailsRequest?: Subscription;

  private requestedLanguageVersion: number | null = null;

  private observedBookingId: number | null = null;

  // ========================================
  // LIFECYCLE
  // ========================================

  constructor() {
    effect(() => {
      const languageVersion = this.languageService.languageVersion();

      const booking = this.booking();

      untracked(() => {
        if (!this.isSameSession()) {
          return;
        }

        // Protect against component input changes.
        if (this.observedBookingId !== booking.bookingId) {
          this.observedBookingId = booking.bookingId;

          this.cancelDetailsRequest();

          this.details.set(null);
          this.isExpanded.set(false);
          this.isLoadingCalendar.set(false);
          this.calendarError.set(false);
          this.loadedLanguageVersion.set(null);

          this.requestedLanguageVersion = null;
        }

        // Calendar options are only available
        // for confirmed bookings.
        if (booking.status.toLowerCase() !== 'confirmed') {
          this.cancelDetailsRequest();

          this.isExpanded.set(false);
          this.isLoadingCalendar.set(false);
          this.details.set(null);
          this.loadedLanguageVersion.set(null);

          return;
        }

        // Only refresh expanded calendar panels.
        if (this.isExpanded() && this.requestedLanguageVersion !== languageVersion) {
          this.loadCalendarItems();
        }
      });
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;

      this.cancelDetailsRequest();
    });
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
  // CALENDAR PANEL
  // ========================================

  toggleCalendarPanel(): void {
    if (!this.isSameSession() || !this.isConfirmed()) {
      return;
    }

    if (this.isExpanded()) {
      this.isExpanded.set(false);

      this.cancelDetailsRequest();

      this.isLoadingCalendar.set(false);

      return;
    }

    this.calendar.refresh();

    this.isExpanded.set(true);

    // Reuse existing details only when they
    // belong to the current booking and language.
    if (this.hasCurrentDetails()) {
      return;
    }

    this.loadCalendarItems();
  }

  // ========================================
  // CANCEL DETAILS REQUEST
  // ========================================

  private cancelDetailsRequest(): void {
    this.requestId++;

    this.detailsRequest?.unsubscribe();

    this.detailsRequest = undefined;
  }

  // ========================================
  // LOAD CALENDAR ITEMS
  // ========================================

  loadCalendarItems(): void {
    if (!this.isSameSession() || !this.isConfirmed() || !this.isExpanded()) {
      return;
    }

    this.cancelDetailsRequest();

    const bookingId = this.booking().bookingId;

    const languageVersion = this.languageService.languageVersion();

    const requestId = this.requestId;

    this.requestedLanguageVersion = languageVersion;

    this.isLoadingCalendar.set(true);

    this.calendarError.set(false);

    const isCurrent = (): boolean =>
      this.isSameSession() &&
      this.isExpanded() &&
      this.isConfirmed() &&
      requestId === this.requestId &&
      bookingId === this.booking().bookingId &&
      languageVersion === this.languageService.languageVersion();

    this.detailsRequest = this.bookingService
      .getBookingById(bookingId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          if (response.bookingId !== bookingId) {
            this.isLoadingCalendar.set(false);

            this.calendarError.set(true);

            return;
          }

          this.details.set(response);

          this.loadedLanguageVersion.set(languageVersion);

          this.isLoadingCalendar.set(false);

          this.calendarError.set(false);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load booking items:', error);

          this.isLoadingCalendar.set(false);

          this.calendarError.set(true);
        },
      });
  }

  // ========================================
  // CALENDAR ELIGIBILITY
  // ========================================

  canAdd(item: BookingItemDetailsResponse): boolean {
    return (
      this.isSameSession() &&
      this.isConfirmed() &&
      this.hasCurrentDetails() &&
      !this.isLoadingCalendar() &&
      !this.calendarError() &&
      this.details()?.status.toLowerCase() === 'confirmed' &&
      this.details()?.items.some(
        (currentItem) => currentItem.bookingItemId === item.bookingItemId,
      ) === true
    );
  }

  isAdded(item: BookingItemDetailsResponse): boolean {
    return this.calendar.isSaved(this.booking().bookingId, item.bookingItemId);
  }

  // ========================================
  // CALENDAR ACTIONS
  // ========================================

  toggleItem(item: BookingItemDetailsResponse): void {
    if (!this.canAdd(item)) {
      return;
    }

    const bookingId = this.booking().bookingId;

    const wasAdded = this.isAdded(item);

    const success = wasAdded
      ? this.calendar.remove(bookingId, item.bookingItemId)
      : this.calendar.add(bookingId, item.bookingItemId);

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
}
