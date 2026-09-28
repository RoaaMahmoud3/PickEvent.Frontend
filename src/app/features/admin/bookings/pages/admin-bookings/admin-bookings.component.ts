import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { LucideEye, LucideReceiptText } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { AdminBookingListItem } from '../../models/admin-booking.model';
import { AdminBookingsService } from '../../services/admin-bookings.service';

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [DatePipe, FormsModule, PaginationComponent, LucideEye, LucideReceiptText],
  templateUrl: './admin-bookings.component.html',
  styleUrl: './admin-bookings.component.css',
})
export class AdminBookingsComponent implements OnInit {
  private readonly bookingsService = inject(AdminBookingsService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly router = inject(Router);

  readonly bookings = signal<AdminBookingListItem[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  status = '';

  ngOnInit(): void {
    this.loadBookings();
  }

  onStatusChange(): void {
    this.currentPage.set(1);
    this.loadBookings();
  }

  onPageChange(page: number): void {
    if (page === this.currentPage()) return;

    this.currentPage.set(page);
    this.loadBookings();
  }

  viewBooking(id: number): void {
    this.router.navigate(['/admin/bookings', id]);
  }

  private loadBookings(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.bookingsService
      .getBookings({
        pageNumber: this.currentPage(),
        pageSize: 20,
        status: this.status || undefined,
      })
      .subscribe({
        next: (response) => {
          this.bookings.set(response.data);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Failed to load admin bookings:', error);

          const message = this.getErrorMessage(error, 'Failed to load bookings.');

          this.errorMessage.set(message);
          this.feedback.error(message, 'Bookings Error');
          this.isLoading.set(false);
        },
      });
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') return error.error.detail;

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') return firstError;
    }

    if (typeof error.error?.title === 'string') return error.error.title;

    return fallback;
  }
}
