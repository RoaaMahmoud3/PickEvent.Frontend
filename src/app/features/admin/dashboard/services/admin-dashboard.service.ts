import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { DashboardStatisticsResponse } from '../models/dashboard.model';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  private readonly http = inject(HttpClient);

  getStatistics(): Observable<DashboardStatisticsResponse> {
    return this.http.get<DashboardStatisticsResponse>(
      `${environment.apiBaseUrl}/admin/dashboard/statistics`,
    );
  }
}
