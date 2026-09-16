import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { EventQueryParams } from '../../../user/events/models/event-query-params.model';

import {
  AdminCreateEventRequest,
  AdminEventResponse,
  AdminUpdateEventRequest,
} from '../models/admin-event.model';

@Injectable({
  providedIn: 'root',
})
export class AdminEventsService {
  private readonly http = inject(HttpClient);

  getEvents(queryParams: EventQueryParams = {}): Observable<PaginatedResult<AdminEventResponse>> {
    let params = new HttpParams();

    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<PaginatedResult<AdminEventResponse>>(
      `${environment.apiBaseUrl}/admin/events`,
      { params },
    );
  }

  getEventById(id: number): Observable<AdminEventResponse> {
    return this.http.get<AdminEventResponse>(`${environment.apiBaseUrl}/events/${id}`);
  }

  createEvent(payload: AdminCreateEventRequest): Observable<AdminEventResponse> {
    return this.http.post<AdminEventResponse>(`${environment.apiBaseUrl}/events`, payload);
  }

  updateEvent(id: number, payload: AdminUpdateEventRequest): Observable<AdminEventResponse> {
    return this.http.put<AdminEventResponse>(`${environment.apiBaseUrl}/events/${id}`, payload);
  }

  archiveEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/events/${id}`);
  }

  reactivateEvent(id: number): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/admin/events/${id}/reactivate`, {});
  }
}
