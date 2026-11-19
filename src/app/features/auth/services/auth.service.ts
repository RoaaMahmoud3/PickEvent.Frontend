import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { CookieService } from 'ngx-cookie-service';

import { environment } from '../../../../environments/environment';

export interface RegisterResponse {
  id: number;
  fullName: string;
  email: string;
}

interface LoginResponse {
  id: number;
  fullName: string;
  email: string;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

export interface VerifyPasswordResetCodeResponse {
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly cookieService = inject(CookieService);

  // Identifies a login session within this running app.
  // Changes on login/logout, not on token refresh.
  private sessionVersion = 0;

  getSessionVersion(): number {
    return this.sessionVersion;
  }

  saveTokens(
    accessToken: string,
    refreshToken: string,
    accessTokenExpiresAt: string,
    rememberMe: boolean,
  ): void {
    const expires = rememberMe ? 7 : undefined;

    this.cookieService.set('accessToken', accessToken, expires, '/');

    this.cookieService.set('refreshToken', refreshToken, expires, '/');

    this.cookieService.set('accessTokenExpiresAt', accessTokenExpiresAt, expires, '/');

    if (rememberMe) {
      this.cookieService.set('rememberMe', 'true', 7, '/');
    } else {
      this.cookieService.delete('rememberMe', '/');
    }
  }

  getAccessToken(): string | null {
    const token = this.cookieService.get('accessToken');
    return token || null;
  }

  getRefreshToken(): string | null {
    const token = this.cookieService.get('refreshToken');
    return token || null;
  }

  getRole(): string | null {
    const token = this.getAccessToken();

    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));

      return (
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
        payload.role ??
        null
      );
    } catch {
      return null;
    }
  }

  getUserId(): number | null {
    const token = this.getAccessToken();

    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));

      const userId = Number(payload.sub);

      return Number.isInteger(userId) && userId > 0 ? userId : null;
    } catch {
      return null;
    }
  }

  saveUserFullName(fullName: string, rememberMe: boolean): void {
    const expires = rememberMe ? 7 : undefined;

    this.cookieService.set('userFullName', fullName, expires, '/');
  }

  getUserFullName(): string | null {
    const fullName = this.cookieService.get('userFullName');

    return fullName || null;
  }

  isRemembered(): boolean {
    return this.cookieService.get('rememberMe') === 'true';
  }

  refreshToken(): Observable<RefreshTokenResponse> {
    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {
      return throwError(() => new Error('Refresh token not found.'));
    }

    return this.http
      .post<RefreshTokenResponse>(`${environment.apiBaseUrl}/auth/refresh`, { refreshToken })
      .pipe(
        tap((response) => {
          // Token refresh belongs to the same login session.
          // Do not change sessionVersion.
          this.saveTokens(
            response.accessToken,
            response.refreshToken,
            response.accessTokenExpiresAt,
            this.isRemembered(),
          );
        }),
      );
  }

  clearTokens(): void {
    // Invalidate cached page state from this login.
    this.sessionVersion++;

    this.cookieService.delete('accessToken', '/');
    this.cookieService.delete('refreshToken', '/');
    this.cookieService.delete('accessTokenExpiresAt', '/');
    this.cookieService.delete('rememberMe', '/');
    this.cookieService.delete('userFullName', '/');
  }

  register(payload: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
  }): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${environment.apiBaseUrl}/auth/register`, payload);
  }

  login(payload: { email: string; password: string }): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, payload).pipe(
      tap(() => {
        // Every successful login begins a new session.
        // This includes logging back into the same account.
        this.sessionVersion++;
      }),
    );
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/auth/forgot-password`, { email });
  }

  verifyPasswordResetCode(payload: {
    email: string;
    code: string;
  }): Observable<VerifyPasswordResetCodeResponse> {
    return this.http.post<VerifyPasswordResetCodeResponse>(
      `${environment.apiBaseUrl}/auth/verify-password-reset-code`,
      payload,
    );
  }

  resetPassword(payload: { email: string; token: string; newPassword: string }): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/auth/reset-password`, payload);
  }

  logout(): Observable<void> {
    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {
      return throwError(() => new Error('Refresh token not found.'));
    }

    return this.http.post<void>(`${environment.apiBaseUrl}/auth/logout`, { refreshToken });
  }
}
