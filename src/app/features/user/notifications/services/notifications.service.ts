import { HttpClient, HttpParams } from '@angular/common/http';

import { DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  BehaviorSubject,
  defer,
  filter,
  finalize,
  Observable,
  of,
  shareReplay,
  switchMap,
  take,
  tap,
  throwError,
} from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../auth/services/auth.service';

import { LanguageService } from '../../../../core/services/language.service';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { NotificationResponse } from '../models/notification.model';

// ========================================
// NOTIFICATION MUTATION KEY
// ========================================

type NotificationMutationKey = number | 'all';

@Injectable({
  providedIn: 'root',
})
export class NotificationsService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // SHARED STATE
  // ========================================

  readonly unreadCount = signal(0);

  // ========================================
  // SESSION STATE
  // ========================================

  private stateSession: AuthSessionContext | null = null;

  // ========================================
  // UNREAD COUNT STATE
  // ========================================

  private countRequestId = 0;

  private isCountLoading = false;

  // ========================================
  // MUTATION STATE
  // ========================================

  private mutationRevision = 0;

  private readonly pendingMutations = new Map<NotificationMutationKey, Observable<void>>();

  private readonly pendingMutationCount = new BehaviorSubject<number>(0);

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.synchronizeSession();

    // Reset notification state immediately
    // whenever the authentication session changes.

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.synchronizeSession();
    });

    this.destroyRef.onDestroy(() => {
      this.pendingMutationCount.complete();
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

  // ========================================
  // SYNCHRONIZE SESSION
  // ========================================

  private synchronizeSession(): AuthSessionContext {
    const session = this.authService.getSessionContext();

    const previous = this.stateSession;

    const changed =
      previous === null ||
      previous.userId !== session.userId ||
      previous.version !== session.version ||
      previous.sessionId !== session.sessionId;

    if (changed) {
      this.resetSharedState(session);
    }

    return session;
  }

  // ========================================
  // RESET SHARED STATE
  // ========================================

  private resetSharedState(session: AuthSessionContext): void {
    this.stateSession = session;

    // Invalidate previous request snapshots.

    this.countRequestId++;

    this.mutationRevision++;

    this.isCountLoading = false;

    // Remove the previous account's state.

    this.pendingMutations.clear();

    this.unreadCount.set(0);

    // Release queued reads.
    // Their captured session will be validated.

    this.pendingMutationCount.next(0);
  }

  // ========================================
  // INVALIDATE UNREAD COUNT REQUEST
  // ========================================

  private invalidateCountRequest(): void {
    this.countRequestId++;

    this.isCountLoading = false;
  }

  // ========================================
  // VALIDATE NOTIFICATION ID
  // ========================================

  private isValidNotificationId(id: number): boolean {
    return Number.isSafeInteger(id) && id > 0 && id <= 2147483647;
  }

  // ========================================
  // WAIT FOR PENDING MUTATIONS
  // ========================================

  private waitForPendingMutations(session: AuthSessionContext): Observable<number> {
    return this.pendingMutationCount.pipe(
      filter((count) => count === 0),

      take(1),

      switchMap(() => {
        if (!this.isSameSession(session)) {
          return throwError(() => new SessionChangedError());
        }

        return of(this.mutationRevision);
      }),
    );
  }

  // ========================================
  // GET NOTIFICATIONS
  // ========================================

  getNotifications(
    pageNumber = 1,
    pageSize = 20,
  ): Observable<PaginatedResult<NotificationResponse>> {
    // Capture the caller's session and language.

    const session = this.synchronizeSession();

    const language = this.languageService.language();

    return defer(() => {
      if (!this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      if (
        !Number.isSafeInteger(pageNumber) ||
        pageNumber < 1 ||
        pageNumber > 2147483647 ||
        !Number.isSafeInteger(pageSize) ||
        pageSize < 1 ||
        pageSize > 50
      ) {
        return throwError(() => new Error('Invalid notification pagination.'));
      }

      const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

      // ========================================
      // READ CURRENT NOTIFICATION STATE
      // ========================================

      const readPage = (): Observable<PaginatedResult<NotificationResponse>> =>
        this.waitForPendingMutations(session).pipe(
          switchMap((revision) =>
            this.http
              .get<PaginatedResult<NotificationResponse>>(
                `${environment.apiBaseUrl}/notifications`,
                {
                  params,

                  headers: {
                    'Accept-Language': language,
                  },
                },
              )
              .pipe(
                switchMap((response) => {
                  if (!this.isSameSession(session)) {
                    return throwError(() => new SessionChangedError());
                  }

                  // A read mutation may have
                  // started while loading this page.
                  //
                  // Reload after mutations finish
                  // instead of returning stale data.

                  if (revision !== this.mutationRevision || this.pendingMutations.size > 0) {
                    return readPage();
                  }

                  return of(response);
                }),
              ),
          ),
        );

      return readPage();
    });
  }

  // ========================================
  // LOAD UNREAD COUNT
  // ========================================

  loadUnreadCount(): void {
    const session = this.synchronizeSession();

    if (!this.isSameSession(session)) {
      return;
    }

    // A count requested during a mutation
    // may contain outdated information.
    //
    // The last mutation will request
    // a fresh count when it finishes.

    if (this.pendingMutations.size > 0) {
      return;
    }

    // Avoid duplicate unread-count requests.

    if (this.isCountLoading) {
      return;
    }

    const requestId = ++this.countRequestId;

    const revision = this.mutationRevision;

    this.isCountLoading = true;

    const isCurrent = (): boolean =>
      this.isSameSession(session) &&
      requestId === this.countRequestId &&
      revision === this.mutationRevision &&
      this.pendingMutations.size === 0;

    this.http
      .get<number>(`${environment.apiBaseUrl}/notifications/unread-count`)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          // An older request must not modify
          // a newer request's loading state.

          if (requestId === this.countRequestId) {
            this.isCountLoading = false;
          }
        }),
      )
      .subscribe({
        next: (count) => {
          if (!isCurrent()) {
            return;
          }

          // Preserve the last confirmed count
          // if an invalid response is received.

          if (!Number.isSafeInteger(count) || count < 0) {
            console.warn('Invalid unread notification count.');

            return;
          }

          this.unreadCount.set(count);
        },

        error: (error: unknown) => {
          if (error instanceof SessionChangedError || !isCurrent()) {
            return;
          }

          console.error('Failed to load notification count:', error);
        },
      });
  }

  // ========================================
  // EXECUTE READ MUTATION
  // ========================================

  private mutateReadState(
    key: NotificationMutationKey,

    operation: () => Observable<void>,
  ): Observable<void> {
    // Bind the operation to the session
    // that originally requested it.

    const session = this.synchronizeSession();

    return defer(() => {
      if (!this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      // ========================================
      // DUPLICATE MUTATION PROTECTION
      // ========================================

      const existing = this.pendingMutations.get(key);

      if (existing) {
        return existing;
      }

      // Invalidate GET responses started
      // before this read mutation.

      this.mutationRevision++;

      this.invalidateCountRequest();

      // ========================================
      // CREATE MUTATION REQUEST
      // ========================================

      const request$: Observable<void> = defer(operation).pipe(
        tap(() => {
          if (!this.isSameSession(session)) {
            throw new SessionChangedError();
          }

          // Do not calculate unread counts
          // locally from PATCH responses.
          //
          // The server may have already
          // marked an item as read or created
          // additional notifications.
        }),

        // ========================================
        // MUTATION CLEANUP
        // ========================================

        finalize(() => {
          if (this.pendingMutations.get(key) !== request$) {
            return;
          }

          this.pendingMutations.delete(key);

          if (!this.isSameSession(session)) {
            return;
          }

          const remaining = this.pendingMutations.size;

          // Release notification list requests
          // after all mutations have finished.

          this.pendingMutationCount.next(remaining);

          // Refresh the actual server count
          // after success or failure.

          if (remaining === 0) {
            this.loadUnreadCount();
          }
        }),

        // Keep the mutation active during
        // navigation and language changes.

        shareReplay({
          bufferSize: 1,

          refCount: false,
        }),
      );

      // Register the request before starting it.

      this.pendingMutations.set(key, request$);

      this.pendingMutationCount.next(this.pendingMutations.size);

      return request$;
    });
  }

  // ========================================
  // MARK ONE AS READ
  // ========================================

  markAsRead(id: number): Observable<void> {
    if (!this.isValidNotificationId(id)) {
      return throwError(() => new Error('Invalid notification ID.'));
    }

    return this.mutateReadState(
      id,

      () => this.http.patch<void>(`${environment.apiBaseUrl}/notifications/${id}/read`, {}),
    );
  }

  // ========================================
  // MARK ALL AS READ
  // ========================================

  markAllAsRead(): Observable<void> {
    return this.mutateReadState(
      'all',

      () => this.http.patch<void>(`${environment.apiBaseUrl}/notifications/read-all`, {}),
    );
  }
}
