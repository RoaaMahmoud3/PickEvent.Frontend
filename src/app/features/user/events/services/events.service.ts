import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { EventQueryParams } from '../../../../shared/models/event-query-params.model';
import { environment } from '../../../../../environments/environment';

import {
  EventBookingConfigurationResponse,
  EventResponse,
  EventSessionResponse,
  EventTicketPackageResponse,
} from '../models/event.model';

@Injectable({
  providedIn: 'root',
})
export class EventsService {
  private readonly http = inject(HttpClient);

  getEvents(queryParams: EventQueryParams = {}): Observable<PaginatedResult<EventResponse>> {
    let params = new HttpParams();

    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<PaginatedResult<EventResponse>>(`${environment.apiBaseUrl}/events`, {
      params,
    });
  }

  getEventById(id: number): Observable<EventResponse> {
    return this.http.get<EventResponse>(`${environment.apiBaseUrl}/events/${id}`);
  }

  trackView(eventId: number): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/events/${eventId}/view`, {});
  }

  getEventSessions(eventId: number): Observable<EventSessionResponse[]> {
    return this.http.get<EventSessionResponse[]>(
      `${environment.apiBaseUrl}/events/${eventId}/sessions`,
    );
  }

  getEventTicketPackages(eventId: number): Observable<EventTicketPackageResponse[]> {
    return this.http.get<EventTicketPackageResponse[]>(
      `${environment.apiBaseUrl}/events/${eventId}/ticket-packages`,
    );
  }

  getBookingConfiguration(eventId: number): Observable<EventBookingConfigurationResponse> {
    return this.http.get<EventBookingConfigurationResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/booking-configuration`,
    );
  }

  getRecommendedEvents(pageSize: number = 10): Observable<EventResponse[]> {
    const params = new HttpParams().set('pageSize', pageSize);

    return this.http.get<EventResponse[]>(`${environment.apiBaseUrl}/events/recommended`, {
      params,
    });
  }
}
