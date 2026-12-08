import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';

import { DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  BehaviorSubject,
  catchError,
  defer,
  filter,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  take,
  tap,
  throwError,
} from 'rxjs';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { environment } from '../../../../../environments/environment';

import { FavoriteEventResponse } from '../models/favorite.model';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../auth/services/auth.service';

import { LanguageService } from '../../../../core/services/language.service';

// ========================================
// MODELS
// ========================================

interface FavoriteMutation {
  revision: number;
  isFavorite: boolean;
}

interface PendingFavoriteMutation {
  targetState: boolean;
  request$: Observable<void>;
}

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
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

  readonly favoriteCount = signal(0);

  readonly favoriteIds = signal<Set<number>>(new Set<number>());

  private readonly revisionState = signal(0);

  readonly changeRevision = this.revisionState.asReadonly();

  // ========================================
  // SESSION STATE
  // ========================================

  private stateSession: AuthSessionContext | null = null;

  private countRequestId = 0;

  private readEpoch = 0;

  private hasConfirmedCount = false;

  private readonly mutations = new Map<number, FavoriteMutation>();

  private readonly pendingMutations = new Map<number, PendingFavoriteMutation>();

  private readonly pendingMutationCount = new BehaviorSubject<number>(0);

  private readonly pendingFavoriteIds = signal<ReadonlySet<number>>(new Set<number>());

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.synchronizeSession();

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

  private synchronizeSession(): AuthSessionContext {
    const session = this.authService.getSessionContext();

    const previous = this.stateSession;

    if (
      previous === null ||
      previous.userId !== session.userId ||
      previous.version !== session.version ||
      previous.sessionId !== session.sessionId
    ) {
      this.stateSession = session;

      this.readEpoch++;

      this.countRequestId++;

      this.hasConfirmedCount = false;

      this.mutations.clear();

      this.pendingMutations.clear();

      this.favoriteCount.set(0);

      this.favoriteIds.set(new Set<number>());

      this.revisionState.update((revision) => revision + 1);

      this.publishPendingMutations();
    }

    return session;
  }

  // ========================================
  // FAVORITE REVISION
  // ========================================

  getMutationRevision(): number {
    this.synchronizeSession();

    return this.changeRevision();
  }

  // ========================================
  // RECONCILE EVENTS
  // ========================================

  reconcileEvents<
    T extends {
      id: number;
      isFavorite: boolean;
    },
  >(events: readonly T[], sinceRevision: number): T[] {
    const session = this.synchronizeSession();

    if (!this.isSameSession(session)) {
      return [...events];
    }

    return events.map((event) => {
      const mutation = this.mutations.get(event.id);

      if (
        !mutation ||
        mutation.revision <= sinceRevision ||
        mutation.isFavorite === event.isFavorite
      ) {
        return event;
      }

      return {
        ...event,
        isFavorite: mutation.isFavorite,
      };
    });
  }

  // ========================================
  // EVENT ID VALIDATION
  // ========================================

  private isValidEventId(eventId: number): boolean {
    return Number.isSafeInteger(eventId) && eventId > 0 && eventId <= 2147483647;
  }

  // ========================================
  // KNOWN FAVORITE STATE
  // ========================================

  private updateFavoriteId(eventId: number, isFavorite: boolean): void {
    const current = this.favoriteIds();

    if (current.has(eventId) === isFavorite) {
      return;
    }

    const next = new Set(current);

    if (isFavorite) {
      next.add(eventId);
    } else {
      next.delete(eventId);
    }

    this.favoriteIds.set(next);
  }

  // ========================================
  // CONFIRMED MUTATION
  // ========================================

  private applyMutation(
    session: AuthSessionContext,
    eventId: number,
    isFavorite: boolean,
    changedOnServer: boolean,
  ): void {
    if (!this.isSameSession(session)) {
      return;
    }

    const revision = this.changeRevision() + 1;

    this.mutations.set(eventId, {
      revision,
      isFavorite,
    });

    this.updateFavoriteId(eventId, isFavorite);

    if (this.hasConfirmedCount && changedOnServer) {
      this.favoriteCount.update((count) => (isFavorite ? count + 1 : Math.max(0, count - 1)));
    }

    this.revisionState.set(revision);
  }

  // ========================================
  // IDEMPOTENT RESPONSES
  // ========================================

  private isDesiredStateAlreadyApplied(error: unknown, targetState: boolean): boolean {
    if (!(error instanceof HttpErrorResponse)) {
      return false;
    }

    const code = error.error?.title;

    return targetState
      ? error.status === 409 && code === 'Favorite.AlreadyExists'
      : error.status === 404 && code === 'Favorite.NotFound';
  }

  // ========================================
  // FAVORITE MUTATIONS
  // ========================================

  private mutateFavorite(eventId: number, targetState: boolean): Observable<void> {
    const session = this.synchronizeSession();

    return defer(() => {
      if (!this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      if (!this.isValidEventId(eventId)) {
        return throwError(() => new Error('Invalid event ID.'));
      }

      const existing = this.pendingMutations.get(eventId);

      if (existing) {
        return existing.targetState === targetState
          ? existing.request$
          : throwError(() => new Error('A favorite update is already in progress.'));
      }

      // Invalidate reads started before this mutation.

      this.readEpoch++;

      this.countRequestId++;

      const url = `${environment.apiBaseUrl}/favorites/${eventId}`;

      const source$ = targetState ? this.http.post<void>(url, {}) : this.http.delete<void>(url);

      const request$: Observable<void> = source$.pipe(
        map(() => true),

        catchError((error: unknown) => {
          if (!this.isSameSession(session)) {
            return throwError(() => new SessionChangedError());
          }

          if (this.isDesiredStateAlreadyApplied(error, targetState)) {
            return of(false);
          }

          this.hasConfirmedCount = false;

          // A failed request may have an
          // uncertain server outcome.

          this.revisionState.update((revision) => revision + 1);

          return throwError(() => error);
        }),

        tap((changedOnServer) => {
          if (!this.isSameSession(session)) {
            throw new SessionChangedError();
          }

          this.applyMutation(session, eventId, targetState, changedOnServer);
        }),

        map(() => void 0),

        finalize(() => {
          const pending = this.pendingMutations.get(eventId);

          if (pending?.request$ !== request$) {
            return;
          }

          this.pendingMutations.delete(eventId);

          if (!this.isSameSession(session)) {
            return;
          }

          this.readEpoch++;

          this.countRequestId++;

          const remaining = this.pendingMutations.size;

          this.publishPendingMutations();

          if (remaining === 0) {
            this.refreshFavoriteCount();
          }
        }),

        shareReplay({
          bufferSize: 1,
          refCount: false,
        }),
      );

      this.pendingMutations.set(eventId, {
        targetState,
        request$,
      });

      this.publishPendingMutations();

      return request$;
    });
  }

  // ========================================
  // ADD / REMOVE
  // ========================================

  addFavorite(eventId: number): Observable<void> {
    return this.mutateFavorite(eventId, true);
  }

  removeFavorite(eventId: number): Observable<void> {
    return this.mutateFavorite(eventId, false);
  }

  // ========================================
  // WAIT FOR MUTATIONS
  // ========================================

  private waitForPendingMutations(session: AuthSessionContext): Observable<number> {
    return this.pendingMutationCount.pipe(
      filter((count) => count === 0),

      take(1),

      switchMap(() => {
        if (!this.isSameSession(session)) {
          return throwError(() => new SessionChangedError());
        }

        return of(this.readEpoch);
      }),
    );
  }

  // ========================================
  // GET FAVORITES
  // ========================================

  getFavorites(pageNumber = 1, pageSize = 20): Observable<PaginatedResult<FavoriteEventResponse>> {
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
        return throwError(() => new Error('Invalid favorites pagination.'));
      }

      const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

      const readPage = (): Observable<PaginatedResult<FavoriteEventResponse>> =>
        this.waitForPendingMutations(session).pipe(
          switchMap((epoch) => {
            const requestId = ++this.countRequestId;

            return this.http
              .get<PaginatedResult<FavoriteEventResponse>>(`${environment.apiBaseUrl}/favorites`, {
                params,

                headers: {
                  'Accept-Language': language,
                },
              })
              .pipe(
                switchMap((response) => {
                  if (!this.isSameSession(session)) {
                    return throwError(() => new SessionChangedError());
                  }

                  // Reload if the list changed while
                  // the GET request was running.

                  if (epoch !== this.readEpoch || this.pendingMutations.size > 0) {
                    return readPage();
                  }

                  if (requestId === this.countRequestId) {
                    this.favoriteCount.set(Math.max(0, response.totalCount));

                    this.hasConfirmedCount = true;

                    const ids = new Set(this.favoriteIds());

                    for (const item of response.data) {
                      ids.add(item.eventId);
                    }

                    this.favoriteIds.set(ids);
                  }

                  return of(response);
                }),
              );
          }),
        );

      return readPage();
    });
  }

  // ========================================
  // REFRESH COUNTER
  // ========================================

  private refreshFavoriteCount(): void {
    const session = this.synchronizeSession();

    if (!this.isSameSession(session) || this.pendingMutations.size > 0) {
      return;
    }

    this.getFavorites(1, 1)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error: unknown) => {
          if (error instanceof SessionChangedError || !this.isSameSession(session)) {
            return;
          }

          console.warn('Could not refresh favorite count.');
        },
      });
  }

  // ========================================
  // SYNCHRONIZE FAVORITE STATE
  // ========================================

  setFavoriteState(eventId: number, isFavorite: boolean): void {
    const session = this.synchronizeSession();

    if (
      !this.isSameSession(session) ||
      !this.isValidEventId(eventId) ||
      this.pendingMutations.has(eventId)
    ) {
      return;
    }

    this.updateFavoriteId(eventId, isFavorite);
  }

  // ========================================
  // READ SHARED STATE
  // ========================================

  isFavorite(eventId: number): boolean {
    return (
      this.stateSession !== null &&
      this.isSameSession(this.stateSession) &&
      this.favoriteIds().has(eventId)
    );
  }

  isUpdatingFavorite(eventId: number): boolean {
    return (
      this.stateSession !== null &&
      this.isSameSession(this.stateSession) &&
      this.pendingFavoriteIds().has(eventId)
    );
  }

  // ========================================
  // PUBLISH PENDING MUTATIONS
  // ========================================

  private publishPendingMutations(): void {
    this.pendingFavoriteIds.set(new Set(this.pendingMutations.keys()));

    this.pendingMutationCount.next(this.pendingMutations.size);
  }
}
