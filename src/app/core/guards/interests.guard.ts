import { HttpErrorResponse } from '@angular/common/http';

import { inject } from '@angular/core';

import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { catchError, defaultIfEmpty, map, Observable, of, switchMap } from 'rxjs';

import { AuthService, SessionChangedError } from '../../features/auth/services/auth.service';

import { InterestsService } from '../../features/user/interests/services/interests.service';

import { UiFeedbackService } from '../services/ui-feedback.service';
import { TranslationService } from '../services/translation.service';

import { checkAuthSession } from './auth.guard';

// ========================================
// INTERESTS CONFIGURATION
// ========================================

const MINIMUM_INTERESTS = 3;

// ========================================
// SHARED INTERESTS CHECK
// ========================================

export function checkInterests(setupPage = false): Observable<boolean | UrlTree> {
  const authService = inject(AuthService);

  const interestsService = inject(InterestsService);

  const router = inject(Router);

  const feedback = inject(UiFeedbackService);

  const translation = inject(TranslationService);

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  return checkAuthSession('User').pipe(
    switchMap((authorized) => {
      if (authorized !== true) {
        return of(authorized);
      }

      const session = authService.getSessionContext();

      // ========================================
      // LOAD INTERESTS
      // ========================================

      return interestsService.getMyInterests().pipe(
        map((interests): boolean | UrlTree => {
          if (!authService.isCurrentSession(session)) {
            return false;
          }

          const hasEnoughInterests = interests.length >= MINIMUM_INTERESTS;

          // ========================================
          // SETUP PAGE
          // ========================================

          if (setupPage) {
            return hasEnoughInterests ? router.parseUrl('/explore') : true;
          }

          // ========================================
          // REGULAR USER PAGES
          // ========================================

          return hasEnoughInterests ? true : router.parseUrl('/interests');
        }),

        // ========================================
        // ERROR HANDLING
        // ========================================

        catchError((error: unknown) => {
          if (error instanceof SessionChangedError || !authService.isCurrentSession(session)) {
            return of(false);
          }

          const message =
            error instanceof HttpErrorResponse && error.status === 0
              ? 'auth.error.network'
              : 'interests.loadError';

          feedback.error(translation.t(message), translation.t('interests.feedbackTitle'));

          return of(false);
        }),

        defaultIfEmpty(false),
      );
    }),

    defaultIfEmpty(false),
  );
}

// ========================================
// INTERESTS GUARD
// ========================================

export const interestsGuard: CanActivateFn = () => checkInterests();
