import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import {
  AdminBookingDetails,
  AdminBookingListItem,
  AdminBookingQueryParams,
} from '../models/admin-booking.model';

@Injectable({
  providedIn: 'root',
})
export class AdminBookingsService {
  private readonly http = inject(HttpClient);

  getBookings(
    queryParams: AdminBookingQueryParams = {},
  ): Observable<PaginatedResult<AdminBookingListItem>> {
    let params = new HttpParams();

    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<PaginatedResult<AdminBookingListItem>>(
      `${environment.apiBaseUrl}/admin/bookings`,
      { params },
    );
  }

  getBookingById(id: number): Observable<AdminBookingDetails> {
    return this.http.get<AdminBookingDetails>(`${environment.apiBaseUrl}/admin/bookings/${id}`);
  }
}
