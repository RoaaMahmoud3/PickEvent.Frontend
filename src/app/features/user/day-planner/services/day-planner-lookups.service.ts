import { HttpClient } from '@angular/common/http';

import { inject, Injectable } from '@angular/core';

import { defer, forkJoin, map, Observable, throwError } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { AuthService, SessionChangedError } from '../../../auth/services/auth.service';

import { CategoriesService } from '../../categories/services/categories.service';

import type { PlannerLocationsResponse, PlannerLookups } from '../models/day-planner-lookups.model';

@Injectable({
  providedIn: 'root',
})
export class DayPlannerLookupsService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly authService = inject(AuthService);

  private readonly categoriesService = inject(CategoriesService);

  // ========================================
  // LOAD PLANNER LOOKUPS
  // ========================================

  load(): Observable<PlannerLookups> {
    const session = this.authService.getSessionContext();

    return defer(() => {
      if (
        !this.authService.checkTabSession() ||
        session.userId === null ||
        session.sessionId === null ||
        !this.authService.isCurrentSession(session)
      ) {
        return throwError(() => new SessionChangedError());
      }

      return forkJoin({
        locations: this.http.get<PlannerLocationsResponse>(
          `${environment.apiBaseUrl}/day-planner/locations`,
        ),

        categories: this.categoriesService.getCategories(),
      }).pipe(
        map(({ locations, categories }) => {
          if (!this.authService.isCurrentSession(session)) {
            throw new SessionChangedError();
          }

          return {
            cities: locations.cities,

            areas: locations.areas,

            categories,
          };
        }),
      );
    });
  }
}
