import { HttpClient, HttpParams } from '@angular/common/http';

import { inject, Injectable, signal } from '@angular/core';

import { defer, Observable, tap } from 'rxjs';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { environment } from '../../../../../environments/environment';

import { FavoriteEventResponse } from '../models/favorite.model';

import { AuthService } from '../../../auth/services/auth.service';

interface FavoriteSession {
  userId: number | null;
  version: number;
}

interface FavoriteMutation {
  revision: number;
  isFavorite: boolean;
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

  // ========================================
  // SHARED STATE
  // ========================================

  readonly favoriteCount = signal(0);

  readonly favoriteIds = signal<Set<number>>(new Set());

  // ========================================
  // SESSION & MUTATION STATE
  // ========================================

  private stateSession: FavoriteSession | null = null;

  private mutationRevision = 0;

  private countRequestId = 0;

  private readonly mutations = new Map<number, FavoriteMutation>();

  // ========================================
  // SESSION MANAGEMENT
  // ========================================

  private captureSession(): FavoriteSession {
    return {
      userId: this.authService.getUserId(),
      version: this.authService.getSessionVersion(),
    };
  }

  private isSameSession(session: FavoriteSession): boolean {
    return (
      session.userId !== null &&
      this.authService.getUserId() === session.userId &&
      this.authService.getSessionVersion() === session.version
    );
  }

  private synchronizeSession(): FavoriteSession {
    const session = this.captureSession();

    if (
      this.stateSession?.userId !== session.userId ||
      this.stateSession?.version !== session.version
    ) {
      this.stateSession = session;

      this.mutationRevision++;

      this.countRequestId++;

      this.mutations.clear();

      this.favoriteCount.set(0);

      this.favoriteIds.set(new Set<number>());
    }

    return session;
  }

  // ========================================
  // SHARED FAVORITE MUTATIONS
  // ========================================

  getMutationRevision(): number {
    this.synchronizeSession();

    return this.mutationRevision;
  }

  reconcileEvents<T extends { id: number; isFavorite: boolean }>(
    events: readonly T[],
    sinceRevision: number,
  ): T[] {
    this.synchronizeSession();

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

  private applyMutation(session: FavoriteSession, eventId: number, isFavorite: boolean): void {
    if (!this.isSameSession(session)) {
      return;
    }

    this.mutationRevision++;

    this.countRequestId++;

    this.mutations.set(eventId, {
      revision: this.mutationRevision,
      isFavorite,
    });

    this.setFavoriteState(eventId, isFavorite);

    this.favoriteCount.update((count) => (isFavorite ? count + 1 : Math.max(0, count - 1)));
  }

  // ========================================
  // ADD FAVORITE
  // ========================================

  addFavorite(eventId: number): Observable<void> {
    return defer(() => {
      const session = this.synchronizeSession();

      return this.http.post<void>(`${environment.apiBaseUrl}/favorites/${eventId}`, {}).pipe(
        tap(() => {
          this.applyMutation(session, eventId, true);
        }),
      );
    });
  }

  // ========================================
  // REMOVE FAVORITE
  // ========================================

  removeFavorite(eventId: number): Observable<void> {
    return defer(() => {
      const session = this.synchronizeSession();

      return this.http.delete<void>(`${environment.apiBaseUrl}/favorites/${eventId}`).pipe(
        tap(() => {
          this.applyMutation(session, eventId, false);
        }),
      );
    });
  }

  // ========================================
  // GET FAVORITES
  // ========================================

  getFavorites(
    pageNumber: number = 1,
    pageSize: number = 20,
  ): Observable<PaginatedResult<FavoriteEventResponse>> {
    return defer(() => {
      const session = this.synchronizeSession();

      const requestId = ++this.countRequestId;

      const params = new HttpParams()
        .set('pageNumber', pageNumber.toString())
        .set('pageSize', pageSize.toString());

      return this.http
        .get<PaginatedResult<FavoriteEventResponse>>(`${environment.apiBaseUrl}/favorites`, {
          params,
        })
        .pipe(
          tap((response) => {
            if (!this.isSameSession(session) || requestId !== this.countRequestId) {
              return;
            }

            this.favoriteCount.set(response.totalCount);
          }),
        );
    });
  }

  // ========================================
  // FAVORITE STATE
  // ========================================

  setFavoriteState(eventId: number, isFavorite: boolean): void {
    const session = this.synchronizeSession();

    if (session.userId === null) {
      return;
    }

    const ids = new Set(this.favoriteIds());

    if (isFavorite) {
      ids.add(eventId);
    } else {
      ids.delete(eventId);
    }

    this.favoriteIds.set(ids);
  }

  isFavorite(eventId: number): boolean {
    return (
      this.stateSession !== null &&
      this.isSameSession(this.stateSession) &&
      this.favoriteIds().has(eventId)
    );
  }
}
