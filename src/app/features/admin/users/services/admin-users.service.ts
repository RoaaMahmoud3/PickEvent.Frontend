import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { AdminUser, AdminUserQueryParams } from '../models/admin-user.model';

@Injectable({
  providedIn: 'root',
})
export class AdminUsersService {
  private readonly http = inject(HttpClient);

  getUsers(queryParams: AdminUserQueryParams = {}): Observable<PaginatedResult<AdminUser>> {
    let params = new HttpParams();

    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<PaginatedResult<AdminUser>>(`${environment.apiBaseUrl}/admin/users`, {
      params,
    });
  }
}
