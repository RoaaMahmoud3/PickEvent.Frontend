import { inject } from '@angular/core';

import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { defaultIfEmpty, map, Observable } from 'rxjs';

import { AuthService } from '../../features/auth/services/auth.service';

// ========================================
// REQUIRED ROLE
// ========================================

type RequiredRole = 'Any' | 'Admin' | 'User';

// ========================================
// SHARED AUTHENTICATION CHECK
// ========================================

export function checkAuthSession(
  requiredRole: RequiredRole = 'Any',
): Observable<boolean | UrlTree> {
  const authService = inject(AuthService);

  const router = inject(Router);

  const session = authService.getSessionContext();

  return authService.ensureAuthenticated().pipe(
    map((authenticated): boolean | UrlTree => {
      // ========================================
      // AUTHENTICATION FAILED
      // ========================================

      if (!authenticated) {
        if (authService.getSessionVersion() === session.version && !authService.getAccessToken()) {
          return router.parseUrl('/login');
        }

        // Session expiration is handled
        // centrally by AuthService.

        return false;
      }

      if (!authService.isCurrentSession(session)) {
        return false;
      }

      const role = authService.getRole();

      // ========================================
      // ADMIN ACCESS
      // ========================================

      if (requiredRole === 'Admin') {
        if (role === 'Admin') {
          return true;
        }

        return role === 'User' ? router.parseUrl('/explore') : false;
      }

      // ========================================
      // USER ACCESS
      // ========================================

      if (requiredRole === 'User') {
        if (role === 'User') {
          return true;
        }

        return role === 'Admin' ? router.parseUrl('/admin') : false;
      }

      return role === 'Admin' || role === 'User';
    }),

    defaultIfEmpty(false),
  );
}

// ========================================
// AUTH GUARD
// ========================================

export const authGuard: CanActivateFn = () => checkAuthSession();
