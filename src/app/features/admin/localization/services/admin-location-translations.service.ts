import { HttpClient, HttpParams } from '@angular/common/http';

import { inject, Injectable } from '@angular/core';

import { EMPTY, Observable, expand, map, of, reduce, throwError } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import {
  CreateLocationTranslationRequest,
  LocationTranslationQueryParams,
  LocationTranslationResponse,
  PatchLocationTranslationRequest,
} from '../models/admin-localization.model';

import {
  getMatchingAdminLocationTranslations,
  isValidAdminLocationContext,
  normalizeAdminLocationContext,
} from '../helpers/admin-location.helper';

import type { AdminLocationContext } from '../helpers/admin-location.helper';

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
  // FIND ALL MATCHING TRANSLATIONS
  // ========================================

  findMatchingTranslations(
    context: AdminLocationContext,
  ): Observable<LocationTranslationResponse[]> {
    const normalized = normalizeAdminLocationContext(context);

    const search = normalized.originalText;

    // Empty venue or hall values do not need translations.
    if (search === null) {
      return of([]);
    }

    if (!isValidAdminLocationContext(normalized)) {
      return throwError(() => new Error('Invalid location translation context.'));
    }

    const pageSize = 100;

    // Do not restrict the request by city or event.
    // Doing so would exclude applicable global translations
    // and other valid scopes.

    return this.getLocationTranslations({
      search,

      pageNumber: 1,

      pageSize,
    }).pipe(
      expand((page) => {
        const nextPage = page.nextPage;

        if (nextPage === null || nextPage <= page.currentPage || nextPage > page.totalPages) {
          return EMPTY;
        }

        return this.getLocationTranslations({
          search,

          pageNumber: nextPage,

          pageSize,
        });
      }, 1),

      reduce(
        (entries, page) => [...entries, ...page.data],

        [] as LocationTranslationResponse[],
      ),

      map((entries) => {
        // Deduplicate records returned across pages.
        const uniqueEntries = [...new Map(entries.map((entry) => [entry.id, entry])).values()];

        return getMatchingAdminLocationTranslations(
          uniqueEntries,

          normalized,
        );
      }),
    );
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
    return this.http.post<LocationTranslationResponse>(
      this.baseUrl,

      request,
    );
  }

  // ========================================
  // UPDATE LOCATION TRANSLATION
  // ========================================

  patchLocationTranslation(
    id: number,

    request: PatchLocationTranslationRequest,
  ): Observable<LocationTranslationResponse> {
    return this.http.patch<LocationTranslationResponse>(
      `${this.baseUrl}/${id}`,

      request,
    );
  }

  // ========================================
  // DELETE LOCATION TRANSLATION
  // ========================================

  deleteLocationTranslation(
    id: number,

    expectedVersion: string,
  ): Observable<void> {
    const params = new HttpParams().set(
      'expectedVersion',

      expectedVersion,
    );

    return this.http.delete<void>(
      `${this.baseUrl}/${id}`,

      { params },
    );
  }
}
