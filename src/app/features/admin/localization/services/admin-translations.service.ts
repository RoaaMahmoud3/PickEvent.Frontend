import { HttpClient } from '@angular/common/http';

import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminTranslationResource,
  AdminTranslationSnapshot,
  PatchAdminTranslationsRequest,
} from '../models/admin-localization.model';

@Injectable({
  providedIn: 'root',
})
export class AdminTranslationsService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${environment.apiBaseUrl}/admin/translations`;

  // ========================================
  // GET TRANSLATION SNAPSHOT
  // ========================================

  getTranslations(
    resource: AdminTranslationResource,
    id: number,
  ): Observable<AdminTranslationSnapshot> {
    return this.http.get<AdminTranslationSnapshot>(`${this.baseUrl}/${resource}/${id}`);
  }

  // ========================================
  // UPDATE TRANSLATIONS
  // ========================================

  patchTranslations(
    resource: AdminTranslationResource,
    id: number,
    request: PatchAdminTranslationsRequest,
  ): Observable<AdminTranslationSnapshot> {
    return this.http.patch<AdminTranslationSnapshot>(`${this.baseUrl}/${resource}/${id}`, request);
  }
}
