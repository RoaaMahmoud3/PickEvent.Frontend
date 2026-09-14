import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { environment } from '../../../../../environments/environment';

import {
  BookingDetailsResponse,
  BookingListItemResponse,
  BookingSummaryResponse,
} from '../models/booking.model';

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  private readonly http = inject(HttpClient);

  createBooking(): Observable<BookingSummaryResponse> {
    return this.http.post<BookingSummaryResponse>(`${environment.apiBaseUrl}/bookings`, {});
  }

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
    return this.http.get<BookingDetailsResponse>(`${environment.apiBaseUrl}/bookings/${bookingId}`);
  }
}
