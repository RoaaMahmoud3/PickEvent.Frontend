import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { environment } from '../../../../../environments/environment';
import { FavoriteEventResponse } from '../models/favorite.model';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly http = inject(HttpClient);

  favoriteCount = signal(0);
  favoriteIds = signal<Set<number>>(new Set());

  addFavorite(eventId: number): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/favorites/${eventId}`, {}).pipe(
      tap(() => {
        const ids = new Set(this.favoriteIds());
        ids.add(eventId);
        this.favoriteIds.set(ids);
        this.favoriteCount.update((count) => count + 1);
      }),
    );
  }

  removeFavorite(eventId: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/favorites/${eventId}`).pipe(
      tap(() => {
        const ids = new Set(this.favoriteIds());
        ids.delete(eventId);
        this.favoriteIds.set(ids);
        this.favoriteCount.update((count) => Math.max(0, count - 1));
      }),
    );
  }
  getFavorites(
    pageNumber: number = 1,
    pageSize: number = 20,
  ): Observable<PaginatedResult<FavoriteEventResponse>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());

    return this.http
      .get<PaginatedResult<FavoriteEventResponse>>(`${environment.apiBaseUrl}/favorites`, {
        params,
      })
      .pipe(
        tap((response) => {
          this.favoriteCount.set(response.totalCount);
        }),
      );
  }

  setFavoriteState(eventId: number, isFavorite: boolean): void {
    const ids = new Set(this.favoriteIds());

    if (isFavorite) {
      ids.add(eventId);
    } else {
      ids.delete(eventId);
    }

    this.favoriteIds.set(ids);
  }

  isFavorite(eventId: number): boolean {
    return this.favoriteIds().has(eventId);
  }
}
