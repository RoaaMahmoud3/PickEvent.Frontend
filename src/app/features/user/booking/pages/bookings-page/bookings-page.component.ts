import { Component, inject, OnInit, signal } from '@angular/core';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { BookingItemComponent } from '../../components/booking-item/booking-item.component';
import { BookingListItemResponse } from '../../models/booking.model';
import { BookingService } from '../../services/booking.service';

@Component({
  selector: 'app-bookings-page',
  standalone: true,
  imports: [BookingItemComponent, PaginationComponent],
  templateUrl: './bookings-page.component.html',
  styleUrl: './bookings-page.component.css',
})
export class BookingsPageComponent implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly feedback = inject(UiFeedbackService);

  bookings = signal<BookingListItemResponse[]>([]);

  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = signal(20);

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(pageNumber: number = 1): void {
    this.bookingService.getBookings(pageNumber, this.pageSize()).subscribe({
      next: (response) => {
        this.bookings.set(response.data);
        this.currentPage.set(response.currentPage);
        this.totalPages.set(response.totalPages);
      },

      error: (error) => {
        console.error('Bookings error:', error);

        this.feedback.error('Could not load your bookings.', 'Bookings');
      },
    });
  }

  onPageChange(pageNumber: number): void {
    this.loadBookings(pageNumber);
  }
}
