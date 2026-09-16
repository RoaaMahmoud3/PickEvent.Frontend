import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminAreaResponse,
  CreateAdminAreaRequest,
} from '../models/admin-area.model';

@Injectable({
  providedIn: 'root',
})
export class AdminAreasService {
  private readonly http = inject(HttpClient);

  getAreas(cityId: number): Observable<AdminAreaResponse[]> {
    const params = new HttpParams().set('cityId', cityId);

    return this.http.get<AdminAreaResponse[]>(
      `${environment.apiBaseUrl}/admin/areas`,
      { params },
    );
  }

  createArea(payload: CreateAdminAreaRequest): Observable<AdminAreaResponse> {
    return this.http.post<AdminAreaResponse>(
      `${environment.apiBaseUrl}/admin/areas`,
      payload,
    );
  }
}