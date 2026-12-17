import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, EMPTY, Observable, tap } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { AuthService } from '../../../auth/services/auth.service';
import { DayPlannerCheckoutService } from '../../day-planner/services/day-planner-checkout.service';
//

import type {
  BookingDetailsResponse,
  BookingListItemResponse,
  BookingSummaryResponse,
} from '../models/booking.model';

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly plannerCheckout = inject(DayPlannerCheckoutService);

  // ========================================
  // CREATE BOOKING
  // ========================================

  createBooking(): Observable<BookingSummaryResponse> {
    return defer(() => {
      const session = this.authService.getSessionContext();
      const snapshot = this.plannerCheckout.capture(session);

      return this.http.post<BookingSummaryResponse>(`${environment.apiBaseUrl}/bookings`, {}).pipe(
        tap((booking) => {
          this.plannerCheckout.register(booking.bookingId, snapshot, session);
        }),
      );
    });
  }

  // ========================================
  // BOOKING QUERIES
  // ========================================

  getBookings(
    pageNumber: number = 1,
    pageSize: number = 20,
  ): Observable<PaginatedResult<BookingListItemResponse>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PaginatedResult<BookingListItemResponse>>(
      `${environment.apiBaseUrl}/bookings`,
      { params },
    );
  }

  getBookingById(bookingId: number): Observable<BookingDetailsResponse> {
    return defer(() => {
      const session = this.authService.getSessionContext();

      return this.http
        .get<BookingDetailsResponse>(`${environment.apiBaseUrl}/bookings/${bookingId}`)
        .pipe(
          tap((booking) => {
            if (booking.bookingId === bookingId && this.authService.isCurrentSession(session)) {
              this.plannerCheckout.reconcile(booking, session);
            }
          }),
        );
    });
  }

  // ========================================
  // PLANNER CHECKOUT RECONCILIATION
  // ========================================

  refreshPlannerBooking(bookingId: number): Observable<BookingDetailsResponse> {
    return defer(() => {
      const session = this.authService.getSessionContext();

      // Ordinary bookings do not require an additional details request.
      if (!this.plannerCheckout.hasPendingBooking(bookingId, session)) {
        return EMPTY;
      }

      return this.getBookingById(bookingId);
    });
  }
}
