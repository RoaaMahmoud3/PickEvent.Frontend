import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AdminOrganizerResponse,
  CreateAdminOrganizerRequest,
} from '../models/admin-organizer.model';

@Injectable({
  providedIn: 'root',
})
export class AdminOrganizersService {
  private readonly http = inject(HttpClient);

  getOrganizers(): Observable<AdminOrganizerResponse[]> {
    return this.http.get<AdminOrganizerResponse[]>(`${environment.apiBaseUrl}/admin/organizers`);
  }

  createOrganizer(payload: CreateAdminOrganizerRequest): Observable<AdminOrganizerResponse> {
    return this.http.post<AdminOrganizerResponse>(
      `${environment.apiBaseUrl}/admin/organizers`,
      payload,
    );
  }
}
