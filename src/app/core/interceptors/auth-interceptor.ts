import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../features/auth/services/auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const accessToken = authService.getAccessToken();
  const isApiRequest = req.url.startsWith(environment.apiBaseUrl);
  const isAuthRequest =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh') ||
    req.url.includes('/auth/logout');

  let request = req;

  if (isApiRequest && accessToken && !isAuthRequest) {
    request = req.clone({
      setHeaders: {Authorization: `Bearer ${accessToken}`}});
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !isApiRequest || isAuthRequest) {
        return throwError(() => error);
      }

      return authService.refreshToken().pipe(
        switchMap((refreshResponse) => {
          const retryRequest = req.clone({
            setHeaders: {Authorization: `Bearer ${refreshResponse.accessToken}`}});
          return next(retryRequest);
        }),
        catchError((refreshError) => {
          authService.clearTokens();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
