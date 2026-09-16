import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminEventTicketPackageRequest,
  AdminEventTicketPackageResponse,
} from '../models/admin-event-ticket-package.model';

@Injectable({
  providedIn: 'root',
})
export class AdminEventTicketPackageService {
  private readonly http = inject(HttpClient);

  getPackages(eventId: number): Observable<AdminEventTicketPackageResponse[]> {
    return this.http.get<AdminEventTicketPackageResponse[]>(
      `${environment.apiBaseUrl}/events/${eventId}/ticket-packages`,
    );
  }

  getPackageById(id: number): Observable<AdminEventTicketPackageResponse> {
    return this.http.get<AdminEventTicketPackageResponse>(
      `${environment.apiBaseUrl}/event-ticket-packages/${id}`,
    );
  }

  createPackage(
    eventId: number,
    payload: AdminEventTicketPackageRequest,
  ): Observable<AdminEventTicketPackageResponse> {
    return this.http.post<AdminEventTicketPackageResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/ticket-packages`,
      payload,
    );
  }

  updatePackage(
    id: number,
    payload: AdminEventTicketPackageRequest,
  ): Observable<AdminEventTicketPackageResponse> {
    return this.http.put<AdminEventTicketPackageResponse>(
      `${environment.apiBaseUrl}/event-ticket-packages/${id}`,
      payload,
    );
  }

  archivePackage(id: number): Observable<void> {
    return this.http.patch<void>(
      `${environment.apiBaseUrl}/event-ticket-packages/${id}/archive`,
      {},
    );
  }

  getLinkedSessions(packageId: number): Observable<number[]> {
    return this.http.get<number[]>(
      `${environment.apiBaseUrl}/event-ticket-packages/${packageId}/sessions`,
    );
  }

  linkSession(packageId: number, sessionId: number): Observable<void> {
    return this.http.post<void>(
      `${environment.apiBaseUrl}/event-ticket-packages/${packageId}/sessions/${sessionId}`,
      {},
    );
  }

  unlinkSession(packageId: number, sessionId: number): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/event-ticket-packages/${packageId}/sessions/${sessionId}`,
    );
  }
}
