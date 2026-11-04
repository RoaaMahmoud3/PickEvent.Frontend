import { CommonModule } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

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

import { BookingService } from '../../services/booking.service';
import { CalendarSelectionService } from '../../../calendar/services/calendar-selection.service';
import { CalendarDateService } from '../../../calendar/services/calendar-date.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

@Component({
  selector: 'app-booking-item',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideCalendarDays, LucideTickets, LucideCreditCard],
  templateUrl: './booking-item.component.html',
  styleUrl: './booking-item.component.css',
})
export class BookingItemComponent {
  private readonly bookingService = inject(BookingService);
  private readonly dates = inject(CalendarDateService);
  private readonly feedback = inject(UiFeedbackService);

  readonly calendar = inject(CalendarSelectionService);

  readonly booking = input.required<BookingListItemResponse>();

  readonly bookingStatusClass = computed(() => getBookingStatusClass(this.booking().status));

  readonly paymentStatusClass = computed(() => getPaymentStatusClass(this.booking().paymentStatus));

  readonly isExpanded = signal(false);
  readonly isLoadingCalendar = signal(false);
  readonly calendarError = signal('');
  readonly details = signal<BookingDetailsResponse | null>(null);

  get isConfirmed(): boolean {
    return this.booking().status.toLowerCase() === 'confirmed';
  }

  toggleCalendarPanel(): void {
    if (!this.isConfirmed) {
      return;
    }

    if (this.isExpanded()) {
      this.isExpanded.set(false);
      return;
    }

    this.calendar.refresh();
    this.isExpanded.set(true);

    const current = this.details();

    if (current?.bookingId === this.booking().bookingId) {
      return;
    }

    this.loadCalendarItems();
  }

  loadCalendarItems(): void {
    this.isLoadingCalendar.set(true);
    this.calendarError.set('');

    const bookingId = this.booking().bookingId;

    this.bookingService.getBookingById(bookingId).subscribe({
      next: (response) => {
        this.isLoadingCalendar.set(false);

        if (response.bookingId !== this.booking().bookingId) {
          return;
        }

        this.details.set(response);
      },
      error: (error) => {
        console.error('Failed to load booking items', error);

        this.isLoadingCalendar.set(false);
        this.calendarError.set('Could not load calendar options. Please try again.');
      },
    });
  }

  // Confirmed bookings can be saved with or without sessions.
  canAdd(_item: BookingItemDetailsResponse): boolean {
    return this.details()?.status.toLowerCase() === 'confirmed';
  }

  isAdded(item: BookingItemDetailsResponse): boolean {
    return this.calendar.isSaved(this.booking().bookingId, item.bookingItemId);
  }

  dateLabel(item: BookingItemDetailsResponse): string {
    return this.dates.formatDate(item.sessionStartDateTime);
  }

  timeLabel(item: BookingItemDetailsResponse): string {
    if (!item.requiresTimeSlot) {
      return 'No specific time slot';
    }

    const start = this.dates.formatTime(item.sessionStartDateTime);

    const end = this.dates.formatTime(item.sessionEndDateTime);

    return end ? `${start} – ${end} (Cairo)` : `${start} (Cairo)`;
  }

  toggleItem(item: BookingItemDetailsResponse): void {
    if (!this.canAdd(item)) {
      return;
    }

    const bookingId = this.booking().bookingId;
    const wasAdded = this.isAdded(item);

    const success = wasAdded
      ? this.calendar.remove(bookingId, item.bookingItemId)
      : this.calendar.add(bookingId, item.bookingItemId);

    if (!success) {
      this.feedback.error('Could not update your calendar.', 'Calendar');
      return;
    }

    this.feedback.success(
      wasAdded ? 'Removed from My Calendar.' : 'Added to My Calendar.',
      'Calendar',
    );
  }
}
