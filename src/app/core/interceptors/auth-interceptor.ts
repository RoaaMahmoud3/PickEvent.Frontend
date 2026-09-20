import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, Observable, shareReplay, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService, RefreshTokenResponse } from '../../features/auth/services/auth.service';

let refreshRequest$: Observable<RefreshTokenResponse> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const accessToken = authService.getAccessToken();
  const isApiRequest = req.url.startsWith(environment.apiBaseUrl);

  const isAuthRequest =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh') ||
    req.url.includes('/auth/logout');

  const request =
    isApiRequest && accessToken && !isAuthRequest
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`,
          },
        })
      : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !isApiRequest || isAuthRequest) {
        return throwError(() => error);
      }

      const latestAccessToken = authService.getAccessToken();

      if (latestAccessToken && latestAccessToken !== accessToken) {
        return next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${latestAccessToken}`,
            },
          }),
        );
      }

      if (!refreshRequest$) {
        refreshRequest$ = authService.refreshToken().pipe(
          catchError((refreshError) => {
            authService.clearTokens();
            void router.navigate(['/login']);
            return throwError(() => refreshError);
          }),
          finalize(() => {
            refreshRequest$ = null;
          }),
          shareReplay({
            bufferSize: 1,
            refCount: false,
          }),
        );
      }

      return refreshRequest$.pipe(
        switchMap((refreshResponse) =>
          next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${refreshResponse.accessToken}`,
              },
            }),
          ),
        ),
      );
    }),
  );
};
