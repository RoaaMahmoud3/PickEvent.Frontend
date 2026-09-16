import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminBookingConfigurationRequest,
  AdminBookingConfigurationResponse,
} from '../models/admin-booking-configuration.model';

@Injectable({
  providedIn: 'root',
})
export class AdminBookingConfigurationService {
  private readonly http = inject(HttpClient);

  getBookingConfiguration(eventId: number): Observable<AdminBookingConfigurationResponse> {
    return this.http.get<AdminBookingConfigurationResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/booking-configuration`,
    );
  }

  createBookingConfiguration(
    eventId: number,
    payload: AdminBookingConfigurationRequest,
  ): Observable<AdminBookingConfigurationResponse> {
    return this.http.post<AdminBookingConfigurationResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/booking-configuration`,
      payload,
    );
  }

  updateBookingConfiguration(
    eventId: number,
    payload: AdminBookingConfigurationRequest,
  ): Observable<AdminBookingConfigurationResponse> {
    return this.http.put<AdminBookingConfigurationResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/booking-configuration`,
      payload,
    );
  }
}
