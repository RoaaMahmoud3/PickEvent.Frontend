import { inject, Injectable } from '@angular/core';

import { TranslationService } from '../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../core/localization/translations';

import { CalendarDateService } from '../../calendar/services/calendar-date.service';

import { BookingItemDetailsResponse } from '../models/booking.model';

const BOOKING_STATUS_KEYS: Readonly<Record<string, TranslationKey>> = {
  pending: 'booking.status.pending',
  confirmed: 'booking.status.confirmed',
  expired: 'booking.status.expired',
};

const PAYMENT_STATUS_KEYS: Readonly<Record<string, TranslationKey>> = {
  pending: 'booking.paymentStatus.pending',
  paid: 'booking.paymentStatus.paid',
  failed: 'booking.paymentStatus.failed',
  expired: 'booking.paymentStatus.expired',
};

@Injectable({
  providedIn: 'root',
})
export class BookingDisplayService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  private readonly calendarDate = inject(CalendarDateService);

  // ========================================
  // STATUS DISPLAY
  // ========================================

  bookingStatus(status: string | null | undefined): string {
    return this.translateStatus(status, BOOKING_STATUS_KEYS);
  }

  paymentStatus(status: string | null | undefined): string {
    return this.translateStatus(status, PAYMENT_STATUS_KEYS);
  }

  private translateStatus(
    status: string | null | undefined,
    keys: Readonly<Record<string, TranslationKey>>,
  ): string {
    if (!status?.trim()) {
      return this.translation.t('common.notAvailable');
    }

    const normalized = status.trim().toLowerCase();

    const key = Object.prototype.hasOwnProperty.call(keys, normalized)
      ? keys[normalized]
      : undefined;

    return key ? this.translation.t(key) : status;
  }

  // ========================================
  // LOCALIZED BOOKING ITEM DISPLAY
  // ========================================

  eventTitle(item: BookingItemDetailsResponse): string {
    return item.displayEventTitle?.trim() || item.eventTitle;
  }

  packageName(item: BookingItemDetailsResponse): string {
    return item.displayTicketPackageName?.trim() || item.ticketPackageName?.trim() || '';
  }

  venue(item: BookingItemDetailsResponse): string {
    return item.displayVenue?.trim() || item.venue?.trim() || '';
  }

  hall(item: BookingItemDetailsResponse): string {
    return item.displayHall?.trim() || item.hall?.trim() || '';
  }

  location(item: BookingItemDetailsResponse): string {
    return [this.venue(item), this.hall(item)].filter(Boolean).join(' · ');
  }

  // ========================================
  // NUMBER & CURRENCY DISPLAY
  // ========================================

  number(value: number): string {
    return this.localeFormat.formatNumber(value);
  }

  currency(value: number, currency: string): string {
    return this.localeFormat.formatCurrency(value, currency);
  }

  // ========================================
  // BOOKING CREATION DATE
  // ========================================

  createdAt(value: string): string {
    if (!value) {
      return this.translation.t('format.dateUnavailable');
    }

    // Booking creation timestamps represent
    // UTC unless an explicit offset is supplied.
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`;

    const timestamp = Date.parse(normalized);

    return this.localeFormat.formatDate(timestamp, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  // ========================================
  // SESSION DATE & TIME
  // ========================================

  sessionDate(value: string | null): string {
    const parsed = this.calendarDate.parse(value);

    return parsed
      ? this.localeFormat.formatDateKey(parsed.dateKey, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : this.translation.t('format.dateUnavailable');
  }

  sessionTime(value: string | null): string {
    const parsed = this.calendarDate.parse(value);

    return parsed ? this.localeFormat.formatTime(parsed.timestamp) : '';
  }

  sessionTimeRange(item: BookingItemDetailsResponse): string {
    if (!item.requiresTimeSlot) {
      return this.translation.t('booking.calendar.noTimeSlot');
    }

    const start = this.sessionTime(item.sessionStartDateTime);

    const end = this.sessionTime(item.sessionEndDateTime);

    if (!start) {
      return this.translation.t('common.notAvailable');
    }

    const range = end ? `${start} – ${end}` : start;

    const timezone = this.translation.t('booking.timezone.cairo');

    return `${range} (${timezone})`;
  }
}
