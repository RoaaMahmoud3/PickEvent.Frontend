import { DOCUMENT } from '@angular/common';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { Router } from '@angular/router';

import {
  Observable,
  Subject,
  TimeoutError,
  catchError,
  defer,
  finalize,
  firstValueFrom,
  from,
  map,
  of,
  shareReplay,
  tap,
  throwError,
  timeout,
} from 'rxjs';

import { CookieService } from 'ngx-cookie-service';

import { environment } from '../../../../environments/environment';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../core/services/translation.service';

import type { TranslationKey } from '../../../core/localization/translations';

// ========================================
// RESPONSE MODELS
// ========================================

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

// ========================================
// SESSION MODELS
// ========================================

interface StoredSession {
  id: string;
  accessToken: string;
  refreshToken: string;
  fullName: string;
  rememberMe: boolean;
}

export interface AuthSessionContext {
  readonly version: number;
  readonly userId: number | null;
  readonly sessionId: string | null;
}

interface RefreshRequest {
  session: AuthSessionContext;
  request$: Observable<RefreshTokenResponse>;
}

export class SessionChangedError extends Error {
  constructor() {
    super('Authentication session has changed.');

    this.name = 'SessionChangedError';
  }
}

// ========================================
// CONFIGURATION
// ========================================

const SESSION_COOKIE = 'pickevent-auth-session';

const SESSION_CHANGE_KEY = 'pickevent-session-change';

const REFRESH_LOCK_NAME = 'pickevent-auth-refresh';

const REQUEST_TIMEOUT = 20000;

const LEGACY_COOKIES = [
  'accessToken',
  'refreshToken',
  'accessTokenExpiresAt',
  'rememberMe',
  'userFullName',
  'pickeventSessionId',
] as const;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly cookies = inject(CookieService);

  private readonly document = inject(DOCUMENT);

  private readonly destroyRef = inject(DestroyRef);

  private readonly router = inject(Router);

  private readonly feedback = inject(UiFeedbackService);

  private readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly sessionVersion = signal(0);

  private readonly sessionChanges = new Subject<number>();

  readonly sessionChanges$ = this.sessionChanges.asObservable();

  private activeSessionId: string | null = null;

  private refreshRequest: RefreshRequest | null = null;

  private loginAttempt = 0;

  private isReloading = false;

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.activeSessionId = this.readStoredSession()?.id ?? null;

    this.removeLegacyCookies();

    this.initializeTabSynchronization();
  }

  // ========================================
  // JWT DECODING
  // ========================================

  private decodeToken(token: string | null): Record<string, unknown> | null {
    if (!token) {
      return null;
    }

    try {
      const parts = token.split('.');

      if (parts.length !== 3 || !parts[1]) {
        return null;
      }

      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');

      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');

      const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));

      const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return null;
      }

      return payload as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  // ========================================
  // USER ID CLAIM
  // ========================================

  private readUserId(claims: Record<string, unknown> | null): number | null {
    const value = claims?.['sub'];

    if (typeof value !== 'number' && typeof value !== 'string') {
      return null;
    }

    if (typeof value === 'string' && !/^\d+$/.test(value)) {
      return null;
    }

    const id = Number(value);

    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  // ========================================
  // ROLE CLAIM
  // ========================================

  private readRole(claims: Record<string, unknown> | null): string | null {
    const value =
      claims?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? claims?.['role'];

    const roles = Array.isArray(value) ? value : [value];

    if (roles.includes('Admin')) {
      return 'Admin';
    }

    if (roles.includes('User')) {
      return 'User';
    }

    return null;
  }

  // ========================================
  // COOKIE STORAGE
  // ========================================

  private readStoredSession(): StoredSession | null {
    try {
      const raw = this.cookies.get(SESSION_COOKIE);

      if (!raw) {
        return null;
      }

      const session = JSON.parse(raw) as StoredSession;

      if (
        !session ||
        typeof session.id !== 'string' ||
        !session.id ||
        typeof session.accessToken !== 'string' ||
        !session.accessToken ||
        typeof session.refreshToken !== 'string' ||
        !session.refreshToken ||
        typeof session.fullName !== 'string' ||
        typeof session.rememberMe !== 'boolean'
      ) {
        return null;
      }

      return session;
    } catch {
      return null;
    }
  }

  private getCurrentSession(): StoredSession | null {
    const session = this.readStoredSession();

    // Never adopt another account without
    // reloading the current application.

    return session && session.id === this.activeSessionId && !this.isReloading ? session : null;
  }

  private writeSession(session: StoredSession): void {
    const secure = this.document.defaultView?.location.protocol === 'https:';

    this.cookies.set(
      SESSION_COOKIE,
      JSON.stringify(session),
      session.rememberMe ? 7 : undefined,
      '/',
      undefined,
      secure,
      'Lax',
    );

    const saved = this.readStoredSession();

    if (
      !saved ||
      saved.id !== session.id ||
      saved.accessToken !== session.accessToken ||
      saved.refreshToken !== session.refreshToken ||
      saved.fullName !== session.fullName ||
      saved.rememberMe !== session.rememberMe
    ) {
      throw new Error('Authentication cookie storage failed.');
    }
  }

  private removeLegacyCookies(): void {
    for (const name of LEGACY_COOKIES) {
      this.cookies.delete(name, '/');
    }
  }

  // ========================================
  // PUBLIC SESSION ACCESS
  // ========================================

  getAccessToken(): string | null {
    return this.getCurrentSession()?.accessToken ?? null;
  }

  getRefreshToken(): string | null {
    return this.getCurrentSession()?.refreshToken ?? null;
  }

  getUserFullName(): string | null {
    return this.getCurrentSession()?.fullName ?? null;
  }

  isRemembered(): boolean {
    return this.getCurrentSession()?.rememberMe ?? false;
  }

  getUserId(): number | null {
    return this.readUserId(this.decodeToken(this.getAccessToken()));
  }

  getRole(): string | null {
    return this.readRole(this.decodeToken(this.getAccessToken()));
  }

  getSessionVersion(): number {
    return this.sessionVersion();
  }

  getSessionContext(): AuthSessionContext {
    return {
      version: this.getSessionVersion(),

      userId: this.getUserId(),

      sessionId: this.activeSessionId,
    };
  }

  isCurrentSession(session: AuthSessionContext): boolean {
    const storedId = this.readStoredSession()?.id ?? null;

    return (
      !this.isReloading &&
      session.version === this.getSessionVersion() &&
      session.sessionId === this.activeSessionId &&
      session.sessionId === storedId &&
      session.userId === this.getUserId()
    );
  }

  private advanceSession(): void {
    this.sessionVersion.update((version) => version + 1);

    this.sessionChanges.next(this.getSessionVersion());
  }

  // ========================================
  // CROSS-TAB SESSION DETECTION
  // ========================================

  checkTabSession(): boolean {
    if (this.isReloading) {
      return false;
    }

    const storedId = this.readStoredSession()?.id ?? null;

    if (storedId === this.activeSessionId) {
      return true;
    }

    this.isReloading = true;

    ++this.loginAttempt;

    this.refreshRequest = null;

    this.advanceSession();

    this.document.defaultView?.location.reload();

    return false;
  }

  private initializeTabSynchronization(): void {
    const window = this.document.defaultView;

    if (!window) {
      return;
    }

    const onStorage = (event: StorageEvent): void => {
      if (event.key === SESSION_CHANGE_KEY || event.key === null) {
        this.checkTabSession();
      }
    };

    const onFocus = (): void => {
      this.checkTabSession();
    };

    window.addEventListener('storage', onStorage);

    window.addEventListener('focus', onFocus);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('storage', onStorage);

      window.removeEventListener('focus', onFocus);

      this.sessionChanges.complete();
    });
  }

  private broadcastSessionChange(): void {
    try {
      this.document.defaultView?.localStorage.setItem(
        SESSION_CHANGE_KEY,
        `${Date.now()}-${Math.random()}`,
      );
    } catch {
      // Session identity is still checked
      // before authenticated requests.
    }
  }

  // ========================================
  // TOKEN VALIDATION
  // ========================================

  private isUsableToken(token: string | null, skewSeconds = 0): boolean {
    const claims = this.decodeToken(token);

    const expiresAt = claims?.['exp'];

    return (
      this.readUserId(claims) !== null &&
      this.readRole(claims) !== null &&
      typeof expiresAt === 'number' &&
      Number.isFinite(expiresAt) &&
      expiresAt > Date.now() / 1000 + skewSeconds
    );
  }

  hasUsableAccessToken(): boolean {
    return this.isUsableToken(this.getAccessToken(), 30);
  }

  private validateTokenResponse(response: RefreshTokenResponse, expectedUserId: number): void {
    if (
      !response ||
      typeof response.accessToken !== 'string' ||
      typeof response.refreshToken !== 'string' ||
      !response.refreshToken.trim() ||
      typeof response.accessTokenExpiresAt !== 'string' ||
      !Number.isFinite(Date.parse(response.accessTokenExpiresAt)) ||
      !this.isUsableToken(response.accessToken) ||
      this.readUserId(this.decodeToken(response.accessToken)) !== expectedUserId
    ) {
      throw new Error('Invalid authentication response.');
    }
  }

  // ========================================
  // REGISTER
  // ========================================

  register(payload: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password: string;
  }): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${environment.apiBaseUrl}/auth/register`, payload);
  }

  // ========================================
  // LOGIN
  // ========================================

  login(
    payload: {
      email: string;
      password: string;
    },
    rememberMe = false,
  ): Observable<LoginResponse> {
    return defer(() => {
      if (!this.checkTabSession()) {
        return throwError(() => new SessionChangedError());
      }

      const attempt = ++this.loginAttempt;

      const previousSession = this.getSessionContext();

      return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, payload).pipe(
        tap((response) => {
          if (attempt !== this.loginAttempt || !this.isCurrentSession(previousSession)) {
            this.revokeUnusedToken(response?.refreshToken);

            throw new SessionChangedError();
          }

          const previousRefreshToken = this.getRefreshToken();

          try {
            this.validateTokenResponse(response, response.id);

            const identifier = this.decodeToken(response.accessToken)?.['jti'];

            if (
              typeof identifier !== 'string' ||
              !identifier ||
              typeof response.fullName !== 'string'
            ) {
              throw new Error('Invalid login session.');
            }

            const session: StoredSession = {
              id: identifier,

              accessToken: response.accessToken,

              refreshToken: response.refreshToken,

              fullName: response.fullName,

              rememberMe,
            };

            this.writeSession(session);

            this.activeSessionId = session.id;

            this.refreshRequest = null;

            this.advanceSession();

            this.broadcastSessionChange();

            this.revokeUnusedToken(previousRefreshToken);
          } catch (error) {
            this.revokeUnusedToken(response?.refreshToken);

            this.checkTabSession();

            throw error;
          }
        }),
      );
    });
  }

  // ========================================
  // CURRENT TOKEN RESPONSE
  // ========================================

  private getCurrentTokenResponse(): RefreshTokenResponse | null {
    const session = this.getCurrentSession();

    if (!session || !this.isUsableToken(session.accessToken)) {
      return null;
    }

    const expiration = this.decodeToken(session.accessToken)?.['exp'];

    if (typeof expiration !== 'number') {
      return null;
    }

    const date = new Date(expiration * 1000);

    if (!Number.isFinite(date.getTime())) {
      return null;
    }

    return {
      accessToken: session.accessToken,

      refreshToken: session.refreshToken,

      accessTokenExpiresAt: date.toISOString(),
    };
  }

  // ========================================
  // CROSS-TAB REFRESH LOCK
  // ========================================

  private executeWithRefreshLock(
    session: AuthSessionContext,
    originalRefreshToken: string,
  ): Observable<RefreshTokenResponse> {
    return defer(() => {
      if (!this.checkTabSession() || !this.isCurrentSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      const locks = this.document.defaultView?.navigator.locks;

      // Preserve compatibility with browsers
      // that do not support the Web Locks API.

      if (!locks) {
        return this.executeRefresh(session, originalRefreshToken);
      }

      // Keep the lock until the refresh response
      // has been validated and stored.

      return from(
        locks.request(REFRESH_LOCK_NAME, { mode: 'exclusive' }, () =>
          firstValueFrom(this.executeRefresh(session, originalRefreshToken)),
        ),
      );
    });
  }

  // ========================================
  // EXECUTE TOKEN REFRESH
  // ========================================

  private executeRefresh(
    session: AuthSessionContext,
    originalRefreshToken: string,
  ): Observable<RefreshTokenResponse> {
    return defer(() => {
      // The session may have changed
      // while waiting for the browser lock.

      if (
        !this.checkTabSession() ||
        !this.isCurrentSession(session) ||
        session.userId === null ||
        !session.sessionId
      ) {
        return throwError(() => new SessionChangedError());
      }

      // Read the latest cookie after
      // acquiring the browser lock.

      const stored = this.getCurrentSession();

      if (!stored) {
        return throwError(() => new SessionChangedError());
      }

      // Another tab may have refreshed
      // while this request was waiting.

      if (stored.refreshToken !== originalRefreshToken && this.hasUsableAccessToken()) {
        const current = this.getCurrentTokenResponse();

        if (current) {
          return of(current);
        }
      }

      const refreshToken = stored.refreshToken;

      const userId = session.userId;

      return this.http
        .post<RefreshTokenResponse>(`${environment.apiBaseUrl}/auth/refresh`, { refreshToken })
        .pipe(
          timeout(REQUEST_TIMEOUT),

          map((response) => {
            // Never write a refresh response
            // into a different session.

            if (!this.isCurrentSession(session)) {
              this.revokeUnusedToken(response?.refreshToken);

              throw new SessionChangedError();
            }

            // Protect against unexpected external
            // token rotation or unsupported locks.

            if (this.getRefreshToken() !== refreshToken) {
              const current = this.getCurrentTokenResponse();

              this.revokeUnusedToken(response?.refreshToken);

              if (current) {
                return current;
              }

              throw new Error('Refresh token changed unexpectedly.');
            }

            try {
              this.validateTokenResponse(response, userId);

              this.writeSession({
                ...stored,

                accessToken: response.accessToken,

                refreshToken: response.refreshToken,
              });

              return response;
            } catch (error) {
              this.revokeUnusedToken(response?.refreshToken);

              throw error;
            }

            // Session identity remains unchanged
            // during normal token rotation.
          }),

          catchError((error: unknown) => {
            if (error instanceof SessionChangedError || !this.isCurrentSession(session)) {
              return throwError(() => new SessionChangedError());
            }

            // Recover a token that was already
            // rotated by another compatible client.

            if (
              error instanceof HttpErrorResponse &&
              error.status === 401 &&
              this.getRefreshToken() !== refreshToken
            ) {
              const current = this.getCurrentTokenResponse();

              if (current) {
                return of(current);
              }
            }

            this.handleRefreshFailure(session, error);

            return throwError(() => error);
          }),
        );
    });
  }

  // ========================================
  // SINGLE-FLIGHT REFRESH
  // ========================================

  refreshToken(session = this.getSessionContext()): Observable<RefreshTokenResponse> {
    return defer(() => {
      if (
        !this.checkTabSession() ||
        !this.isCurrentSession(session) ||
        session.userId === null ||
        !session.sessionId
      ) {
        return throwError(() => new SessionChangedError());
      }

      // Share refresh requests within
      // the current application instance.

      const existing = this.refreshRequest;

      if (existing && this.isCurrentSession(existing.session)) {
        return existing.request$;
      }

      const stored = this.getCurrentSession();

      if (!stored) {
        return throwError(() => new SessionChangedError());
      }

      const originalRefreshToken = stored.refreshToken;

      const request$: Observable<RefreshTokenResponse> = this.executeWithRefreshLock(
        session,
        originalRefreshToken,
      ).pipe(
        finalize(() => {
          if (this.refreshRequest?.request$ === request$) {
            this.refreshRequest = null;
          }
        }),

        shareReplay({
          bufferSize: 1,

          refCount: false,
        }),
      );

      this.refreshRequest = {
        session,

        request$,
      };

      return request$;
    });
  }

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  ensureAuthenticated(): Observable<boolean> {
    return defer(() => {
      if (!this.checkTabSession()) {
        return of(false);
      }

      const session = this.getSessionContext();

      if (!session.sessionId) {
        return of(false);
      }

      if (session.userId === null || this.getRole() === null) {
        this.expireSession(session);

        return of(false);
      }

      if (this.hasUsableAccessToken()) {
        return of(true);
      }

      return this.refreshToken(session).pipe(
        map(() => this.isCurrentSession(session) && this.isUsableToken(this.getAccessToken())),

        catchError(() => of(false)),
      );
    });
  }

  // ========================================
  // REFRESH FAILURE
  // ========================================

  private handleRefreshFailure(session: AuthSessionContext, error: unknown): void {
    if (!this.isCurrentSession(session)) {
      return;
    }

    if (error instanceof HttpErrorResponse && error.status === 429) {
      this.feedback.warning(this.translation.t('auth.error.tooManyRequests'));

      return;
    }

    let message: TranslationKey = 'admin.common.sessionExpired';

    if (
      error instanceof TimeoutError ||
      (error instanceof HttpErrorResponse && (error.status === 0 || error.status === 408))
    ) {
      message = 'auth.error.network';
    } else if (error instanceof HttpErrorResponse && error.status >= 500) {
      message = 'auth.error.server';
    }

    // Do not automatically retry a refresh
    // with an uncertain server outcome.

    this.expireSession(session, message);
  }

  // ========================================
  // CLEAR SESSION
  // ========================================

  clearTokens(): void {
    if (!this.checkTabSession()) {
      return;
    }

    ++this.loginAttempt;

    this.refreshRequest = null;

    this.cookies.delete(SESSION_COOKIE, '/');

    this.removeLegacyCookies();

    this.activeSessionId = null;

    this.advanceSession();

    this.broadcastSessionChange();
  }

  // ========================================
  // SESSION EXPIRATION
  // ========================================

  expireSession(
    session: AuthSessionContext,
    message: TranslationKey = 'admin.common.sessionExpired',
  ): boolean {
    if (!this.isCurrentSession(session)) {
      return false;
    }

    const refreshToken = this.getRefreshToken();

    this.clearTokens();

    this.revokeUnusedToken(refreshToken);

    this.feedback.warning(
      this.translation.t(message),

      this.translation.t('auth.login.pageTitle'),
    );

    void this.router
      .navigate(['/login'], {
        replaceUrl: true,
      })
      .catch(() => {
        console.warn('Could not navigate to login.');
      });

    return true;
  }

  // ========================================
  // SERVER TOKEN REVOCATION
  // ========================================

  private revokeRequest(refreshToken: string): Observable<void> {
    return this.http
      .post<void>(`${environment.apiBaseUrl}/auth/logout`, { refreshToken })
      .pipe(timeout(REQUEST_TIMEOUT));
  }

  private revokeUnusedToken(refreshToken: string | null | undefined): void {
    if (!refreshToken || refreshToken === this.readStoredSession()?.refreshToken) {
      return;
    }

    this.revokeRequest(refreshToken).subscribe({
      error: () => {
        console.warn('Server token revocation could not be confirmed.');
      },
    });
  }

  // ========================================
  // LOGOUT
  // ========================================

  logout(): Observable<void> {
    if (!this.checkTabSession()) {
      return of(void 0);
    }

    const refreshToken = this.getRefreshToken();

    // Local logout remains immediate.

    this.clearTokens();

    return refreshToken ? this.revokeRequest(refreshToken) : of(void 0);
  }

  // ========================================
  // PASSWORD RESET
  // ========================================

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
}
