import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePackage,
  LucideReceiptText,
  LucideTicket,
  LucideUserRound,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { AdminBookingDetails } from '../../models/admin-booking.model';
import { AdminBookingsService } from '../../services/admin-bookings.service';

@Component({
  selector: 'app-admin-booking-details',
  standalone: true,
  imports: [
    DatePipe,
    LucideArrowLeft,
    LucideCalendarDays,
    LucidePackage,
    LucideReceiptText,
    LucideTicket,
    LucideUserRound,
  ],
  templateUrl: './admin-booking-details.component.html',
  styleUrl: './admin-booking-details.component.css',
})
export class AdminBookingDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bookingsService = inject(AdminBookingsService);
  private readonly feedback = inject(UiFeedbackService);

  readonly booking = signal<AdminBookingDetails | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Invalid booking id.');
      this.isLoading.set(false);
      return;
    }

    this.loadBooking(id);
  }

  goBack(): void {
    this.router.navigate(['/admin/bookings']);
  }

  private loadBooking(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.bookingsService.getBookingById(id).subscribe({
      next: (response) => {
        this.booking.set(response);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Failed to load booking details:', error);

        const message = this.getErrorMessage(error, 'Failed to load booking details.');

        this.errorMessage.set(message);
        this.feedback.error(message, 'Booking Details Error');
        this.isLoading.set(false);
      },
    });
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') {
        return firstError;
      }
    }

    if (typeof error.error?.title === 'string') {
      return error.error.title;
    }

    return fallback;
  }
}
