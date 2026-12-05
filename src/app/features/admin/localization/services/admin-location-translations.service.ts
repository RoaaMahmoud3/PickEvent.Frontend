import { HttpClient, HttpParams } from '@angular/common/http';

import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import {
  CreateLocationTranslationRequest,
  LocationTranslationQueryParams,
  LocationTranslationResponse,
  PatchLocationTranslationRequest,
} from '../models/admin-localization.model';

@Injectable({
  providedIn: 'root',
})
export class AdminLocationTranslationsService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${environment.apiBaseUrl}/admin/location-translations`;

  // ========================================
  // GET LOCATION TRANSLATIONS
  // ========================================

  getLocationTranslations(
    query: LocationTranslationQueryParams = {},
  ): Observable<PaginatedResult<LocationTranslationResponse>> {
    let params = new HttpParams();

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }

    return this.http.get<PaginatedResult<LocationTranslationResponse>>(this.baseUrl, { params });
  }

  // ========================================
  // GET LOCATION BY ID
  // ========================================

  getLocationTranslationById(id: number): Observable<LocationTranslationResponse> {
    return this.http.get<LocationTranslationResponse>(`${this.baseUrl}/${id}`);
  }

  // ========================================
  // CREATE LOCATION TRANSLATION
  // ========================================

  createLocationTranslation(
    request: CreateLocationTranslationRequest,
  ): Observable<LocationTranslationResponse> {
    return this.http.post<LocationTranslationResponse>(this.baseUrl, request);
  }

  // ========================================
  // UPDATE LOCATION TRANSLATION
  // ========================================

  patchLocationTranslation(
    id: number,
    request: PatchLocationTranslationRequest,
  ): Observable<LocationTranslationResponse> {
    return this.http.patch<LocationTranslationResponse>(`${this.baseUrl}/${id}`, request);
  }

  // ========================================
  // DELETE LOCATION TRANSLATION
  // ========================================

  deleteLocationTranslation(id: number, expectedVersion: string): Observable<void> {
    const params = new HttpParams().set('expectedVersion', expectedVersion);

    return this.http.delete<void>(`${this.baseUrl}/${id}`, { params });
  }
}
