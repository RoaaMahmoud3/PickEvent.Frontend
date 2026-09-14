import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { BasketResponse } from '../models/basket.model';

@Injectable({
  providedIn: 'root',
})
export class BasketService {
  private readonly http = inject(HttpClient);
  basket = signal<BasketResponse | null>(null);
  itemCount = computed(() => this.basket()?.itemCount ?? 0);

  loadBasket(): void {
    this.getBasket().subscribe({
      error: (error) => {
        console.error('Failed to load basket', error);
      },
    });
  }

  getBasket(): Observable<BasketResponse> {
    return this.http.get<BasketResponse>(`${environment.apiBaseUrl}/basket`).pipe(
      tap((response) => {
        this.basket.set(response);
      }),
    );
  }

  addItem(
    eventId: number,
    sessionId: number | null,
    ticketPackageId: number | null,
    quantity: number,
  ): Observable<string> {
    return this.http
      .post<string>(`${environment.apiBaseUrl}/basket/items`, {
        eventId,
        sessionId,
        ticketPackageId,
        quantity,
      })
      .pipe(
        tap(() => {
          this.loadBasket();
        }),
      );
  }

  updateItemQuantity(itemId: string, quantity: number): Observable<string> {
    return this.http
      .put<string>(`${environment.apiBaseUrl}/basket/items/${itemId}`, {
        itemId,
        quantity,
      })
      .pipe(
        tap(() => {
          this.loadBasket();
        }),
      );
  }

  removeItem(itemId: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/basket/items/${itemId}`).pipe(
      tap(() => {
        this.loadBasket();
      }),
    );
  }

  clearBasket(): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/basket`).pipe(
      tap(() => {
        this.loadBasket();
      }),
    );
  }
}
