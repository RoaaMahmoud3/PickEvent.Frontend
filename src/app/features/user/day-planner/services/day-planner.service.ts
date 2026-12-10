import { HttpClient } from '@angular/common/http';

import { inject, Injectable } from '@angular/core';

import { defer, Observable, tap, throwError } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../auth/services/auth.service';

import { LanguageService } from '../../../../core/services/language.service';

import type {
  DayPlanResponse,
  GenerateDayPlanRequest,
  GetDayPlannerOptionsRequest,
  PlannerOptionsResponse,
  ValidateDayPlanRequest,
} from '../models/day-planner.model';

@Injectable({
  providedIn: 'root',
})
export class DayPlannerService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  private readonly apiUrl = `${environment.apiBaseUrl}/day-planner`;

  // ========================================
  // GENERATE / REGENERATE
  // ========================================

  generate(request: GenerateDayPlanRequest): Observable<DayPlanResponse> {
    return this.post<DayPlanResponse>('generate', request);
  }

  // ========================================
  // MANUAL PLANNING OPTIONS
  // ========================================

  getOptions(request: GetDayPlannerOptionsRequest): Observable<PlannerOptionsResponse> {
    return this.post<PlannerOptionsResponse>('options', request);
  }

  // ========================================
  // VALIDATE CURRENT PLAN
  // ========================================

  validate(request: ValidateDayPlanRequest): Observable<DayPlanResponse> {
    return this.post<DayPlanResponse>('validate', request);
  }

  // ========================================
  // SESSION-SAFE API REQUEST
  // ========================================

  private post<T>(endpoint: 'generate' | 'options' | 'validate', request: object): Observable<T> {
    // Capture the authentication session
    // when the operation is requested.

    const session = this.authService.getSessionContext();

    const language = this.languageService.language();

    // Keep the request independent of later
    // changes to the planner state.

    const payload = structuredClone(request);

    return defer(() => {
      if (!this.authService.checkTabSession() || !this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      return this.http
        .post<T>(`${this.apiUrl}/${endpoint}`, payload, {
          headers: {
            'Accept-Language': language,
          },
        })
        .pipe(
          tap(() => {
            // Never accept a response belonging
            // to a previous authentication session.

            if (!this.isSameSession(session)) {
              throw new SessionChangedError();
            }
          }),
        );
    });
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(session: AuthSessionContext): boolean {
    return (
      session.userId !== null &&
      session.sessionId !== null &&
      this.authService.isCurrentSession(session)
    );
  }
}
