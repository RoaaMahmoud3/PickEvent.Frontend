import { HttpClient } from '@angular/common/http';

import { computed, inject, Injectable, signal } from '@angular/core';

import { defer, Observable, tap } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { BasketResponse } from '../models/basket.model';

import { AuthService } from '../../../auth/services/auth.service';

import { LanguageService } from '../../../../core/services/language.service';

@Injectable({
  providedIn: 'root',
})
export class BasketService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  // ========================================
  // SHARED STATE
  // ========================================

  readonly basket = signal<BasketResponse | null>(null);

  readonly itemCount = computed(() => this.basket()?.itemCount ?? 0);

  readonly loadedLanguageVersion = signal<number | null>(null);

  private requestId = 0;

  // ========================================
  // SESSION HELPERS
  // ========================================

  private captureSession() {
    return {
      userId: this.authService.getUserId(),

      version: this.authService.getSessionVersion(),
    };
  }

  private isSameSession(session: ReturnType<BasketService['captureSession']>): boolean {
    return (
      session.userId !== null &&
      this.authService.getUserId() === session.userId &&
      this.authService.getSessionVersion() === session.version
    );
  }

  // ========================================
  // LOAD BASKET
  // ========================================

  loadBasket(): void {
    if (this.authService.getUserId() === null) {
      this.requestId++;

      this.basket.set(null);
      this.loadedLanguageVersion.set(null);

      return;
    }

    this.getBasket().subscribe({
      error: (error) => {
        console.error('Failed to load basket:', error);
      },
    });
  }

  getBasket(): Observable<BasketResponse> {
    return defer(() => {
      const session = this.captureSession();

      const languageVersion = this.languageService.languageVersion();

      const requestId = ++this.requestId;

      return this.http.get<BasketResponse>(`${environment.apiBaseUrl}/basket`).pipe(
        tap((response) => {
          if (
            requestId !== this.requestId ||
            !this.isSameSession(session) ||
            languageVersion !== this.languageService.languageVersion()
          ) {
            return;
          }

          this.basket.set(response);

          this.loadedLanguageVersion.set(languageVersion);
        }),
      );
    });
  }

  // ========================================
  // MUTATION REFRESH
  // ========================================

  private mutate<T>(request: Observable<T>): Observable<T> {
    return defer(() => {
      const session = this.captureSession();

      return request.pipe(
        tap(() => {
          if (!this.isSameSession(session)) {
            return;
          }

          // Invalidate older GET responses.
          this.requestId++;

          this.loadedLanguageVersion.set(null);

          // Refresh using the current language.
          this.loadBasket();
        }),
      );
    });
  }

  // ========================================
  // ADD ITEM
  // ========================================

  addItem(
    eventId: number,
    sessionId: number | null,
    ticketPackageId: number | null,
    quantity: number,
  ): Observable<string> {
    return this.mutate(
      this.http.post<string>(`${environment.apiBaseUrl}/basket/items`, {
        eventId,
        sessionId,
        ticketPackageId,
        quantity,
      }),
    );
  }

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  updateItemQuantity(itemId: string, quantity: number): Observable<string> {
    return this.mutate(
      this.http.put<string>(`${environment.apiBaseUrl}/basket/items/${itemId}`, {
        itemId,
        quantity,
      }),
    );
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  removeItem(itemId: string): Observable<void> {
    return this.mutate(this.http.delete<void>(`${environment.apiBaseUrl}/basket/items/${itemId}`));
  }

  // ========================================
  // CLEAR BASKET
  // ========================================

  clearBasket(): Observable<void> {
    return this.mutate(this.http.delete<void>(`${environment.apiBaseUrl}/basket`));
  }
}
