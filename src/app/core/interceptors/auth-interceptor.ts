import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';

import { inject } from '@angular/core';

import { catchError, defer, map, mergeMap, switchMap, takeUntil, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';

import { AuthService, SessionChangedError } from '../../features/auth/services/auth.service';

// ========================================
// AUTH ENDPOINTS
// ========================================

const AUTH_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/verify-password-reset-code',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/logout',
]);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // ========================================
  // API REQUEST VALIDATION
  // ========================================

  const apiBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  const requestUrl = req.url.split(/[?#]/)[0];

  const isApiRequest = requestUrl === apiBaseUrl || requestUrl.startsWith(`${apiBaseUrl}/`);

  if (!isApiRequest) {
    return next(req);
  }

  const endpoint = requestUrl.slice(apiBaseUrl.length).replace(/\/+$/, '').toLowerCase();

  // Authentication requests must not enter
  // the automatic refresh pipeline.

  if (AUTH_ENDPOINTS.has(endpoint)) {
    return next(req);
  }

  const authService = inject(AuthService);

  // ========================================
  // CAPTURE SESSION
  // ========================================

  if (!authService.checkTabSession()) {
    return throwError(() => new SessionChangedError());
  }

  const session = authService.getSessionContext();

  const accessToken = authService.getAccessToken();

  if (!accessToken) {
    return next(req);
  }

  if (session.userId === null || session.sessionId === null || authService.getRole() === null) {
    authService.expireSession(session);

    return throwError(() => new SessionChangedError());
  }

  // ========================================
  // SESSION CANCELLATION
  // ========================================

  const sessionCancellation$ = authService.sessionChanges$.pipe(
    mergeMap(() => throwError(() => new SessionChangedError())),
  );

  // ========================================
  // AUTHENTICATED REQUEST
  // ========================================

  const sendWithToken = (token: string) =>
    defer(() => {
      if (!authService.checkTabSession() || !authService.isCurrentSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      return next(
        req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ).pipe(
        map((event) => {
          if (!authService.isCurrentSession(session)) {
            throw new SessionChangedError();
          }

          return event;
        }),

        catchError((error: unknown) => {
          if (!authService.isCurrentSession(session)) {
            return throwError(() => new SessionChangedError());
          }

          return throwError(() => error);
        }),
      );
    });

  // ========================================
  // RETRY ONCE
  // ========================================

  const retryWithToken = (token: string) =>
    sendWithToken(token).pipe(
      catchError((error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          error.status === 401 &&
          authService.isCurrentSession(session) &&
          authService.getAccessToken() === token
        ) {
          authService.expireSession(session);
        }

        return throwError(() => error);
      }),
    );

  // ========================================
  // REQUEST PIPELINE
  // ========================================

  return sendWithToken(accessToken).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      if (!authService.isCurrentSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      // Reuse a token that another request
      // has already refreshed.

      const latestToken = authService.getAccessToken();

      if (latestToken && latestToken !== accessToken && authService.hasUsableAccessToken()) {
        return retryWithToken(latestToken);
      }

      // ========================================
      // SINGLE-FLIGHT REFRESH
      // ========================================

      return authService.refreshToken(session).pipe(
        switchMap(() => {
          if (!authService.isCurrentSession(session)) {
            return throwError(() => new SessionChangedError());
          }

          const refreshedToken = authService.getAccessToken();

          if (!refreshedToken) {
            authService.expireSession(session);

            return throwError(() => new SessionChangedError());
          }

          return retryWithToken(refreshedToken);
        }),
      );
    }),

    // Cancel pending requests and refresh
    // subscribers when their session ends.

    takeUntil(sessionCancellation$),
  );
};
