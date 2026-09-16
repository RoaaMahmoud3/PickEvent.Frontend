import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminEventRecurrenceRequest,
  AdminEventRecurrenceResponse,
} from '../models/admin-event-recurrence.model';

@Injectable({
  providedIn: 'root',
})
export class AdminEventRecurrenceService {
  private readonly http = inject(HttpClient);

  getRecurrence(eventId: number): Observable<AdminEventRecurrenceResponse> {
    return this.http.get<AdminEventRecurrenceResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence`,
    );
  }

  createRecurrence(
    eventId: number,
    payload: AdminEventRecurrenceRequest,
  ): Observable<AdminEventRecurrenceResponse> {
    return this.http.post<AdminEventRecurrenceResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence`,
      payload,
    );
  }

  updateRecurrence(
    eventId: number,
    payload: AdminEventRecurrenceRequest,
  ): Observable<AdminEventRecurrenceResponse> {
    return this.http.put<AdminEventRecurrenceResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence`,
      payload,
    );
  }

  deactivateRecurrence(eventId: number): Observable<void> {
    return this.http.patch<void>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence/deactivate`,
      {},
    );
  }

  reactivateRecurrence(eventId: number): Observable<void> {
    return this.http.patch<void>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence/reactivate`,
      {},
    );
  }

  extendSessions(eventId: number): Observable<void> {
    return this.http.post<void>(
      `${environment.apiBaseUrl}/events/${eventId}/recurrence/extend-sessions`,
      {},
    );
  }
}
