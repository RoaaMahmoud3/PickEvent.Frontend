import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LucideCalendarDays, LucideCreditCard, LucideTickets } from '@lucide/angular';

import { getBookingStatusClass, getPaymentStatusClass } from '../../../../../shared/helpers/status-class.helper';
import { BookingListItemResponse } from '../../models/booking.model';

@Component({
  selector: 'app-booking-item',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideCalendarDays, LucideTickets, LucideCreditCard],
  templateUrl: './booking-item.component.html',
  styleUrl: './booking-item.component.css',
})
export class BookingItemComponent {
  readonly booking = input.required<BookingListItemResponse>();

  readonly bookingStatusClass = computed(() => getBookingStatusClass(this.booking().status));
  readonly paymentStatusClass = computed(() => getPaymentStatusClass(this.booking().paymentStatus));
}