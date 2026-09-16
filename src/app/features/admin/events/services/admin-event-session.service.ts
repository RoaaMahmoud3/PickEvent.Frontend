import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminEventSessionRequest,
  AdminEventSessionResponse,
} from '../models/admin-event-session.model';

@Injectable({
  providedIn: 'root',
})
export class AdminEventSessionService {
  private readonly http = inject(HttpClient);

  getSessions(eventId: number): Observable<AdminEventSessionResponse[]> {
    return this.http.get<AdminEventSessionResponse[]>(
      `${environment.apiBaseUrl}/events/${eventId}/sessions`,
    );
  }

  getSessionById(id: number): Observable<AdminEventSessionResponse> {
    return this.http.get<AdminEventSessionResponse>(
      `${environment.apiBaseUrl}/event-sessions/${id}`,
    );
  }

  createSession(
    eventId: number,
    payload: AdminEventSessionRequest,
  ): Observable<AdminEventSessionResponse> {
    return this.http.post<AdminEventSessionResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/sessions`,
      payload,
    );
  }

  updateSession(
    id: number,
    payload: AdminEventSessionRequest,
  ): Observable<AdminEventSessionResponse> {
    return this.http.put<AdminEventSessionResponse>(
      `${environment.apiBaseUrl}/event-sessions/${id}`,
      payload,
    );
  }

  archiveSession(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/event-sessions/${id}`);
  }
}
