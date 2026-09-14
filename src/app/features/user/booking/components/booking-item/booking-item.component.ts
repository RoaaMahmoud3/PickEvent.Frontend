import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  LucideCalendarDays,
  LucideCreditCard,
  LucideTickets,
} from '@lucide/angular';

import { getBookingStatusClass, getPaymentStatusClass } from '../../../../../shared/helpers/status-class.helper';
import { BookingListItemResponse } from '../../models/booking.model';

@Component({
  selector: 'app-booking-item',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    LucideCalendarDays,
    LucideTickets,
    LucideCreditCard,
  ],
  templateUrl: './booking-item.component.html',
  styleUrl: './booking-item.component.css',
})
export class BookingItemComponent {
  @Input({ required: true }) booking!: BookingListItemResponse;

  get bookingStatusClass(): string {
    return getBookingStatusClass(this.booking.status);
  }

  get paymentStatusClass(): string {
    return getPaymentStatusClass(this.booking.paymentStatus);
  }
}