import { HttpClient } from '@angular/common/http';

import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { concatMap, defer, finalize, from, Observable, shareReplay, tap, throwError } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { BasketResponse } from '../models/basket.model';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../auth/services/auth.service';

import { LanguageService } from '../../../../core/services/language.service';

// ========================================
// PENDING BASKET READ
// ========================================

interface PendingBasketRead {
  session: AuthSessionContext;

  request$: Observable<BasketResponse>;
}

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

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // SHARED STATE
  // ========================================

  readonly basket = signal<BasketResponse | null>(null);

  readonly itemCount = computed(() => this.basket()?.itemCount ?? 0);

  readonly loadedLanguageVersion = signal<number | null>(null);

  // ========================================
  // SESSION STATE
  // ========================================

  private stateSession: AuthSessionContext | null = null;

  // ========================================
  // REQUEST QUEUE
  // ========================================

  private queueTail: Promise<void> = Promise.resolve();

  private pendingRead: PendingBasketRead | null = null;

  private pendingMutationCount = 0;

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.synchronizeSession();

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.synchronizeSession();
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

    // A new account must not wait for
    // the previous account's requests.

    this.queueTail = Promise.resolve();

    this.pendingRead = null;

    this.pendingMutationCount = 0;

    // Remove previous account's basket data.

    this.basket.set(null);

    this.loadedLanguageVersion.set(null);
  }

  // ========================================
  // SERIALIZE BASKET REQUESTS
  // ========================================

  private enqueue<T>(session: AuthSessionContext, operation: () => Observable<T>): Observable<T> {
    const previous = this.queueTail;

    let release!: () => void;

    this.queueTail = new Promise<void>((resolve) => {
      release = resolve;
    });

    return from(previous).pipe(
      concatMap(() => {
        if (!this.isSameSession(session)) {
          return throwError(() => new SessionChangedError());
        }

        return defer(operation);
      }),

      // Always release the queue, even
      // when the current request fails.

      finalize(() => {
        release();
      }),
    );
  }

  // ========================================
  // LOAD BASKET
  // ========================================

  loadBasket(): void {
    const session = this.synchronizeSession();

    if (!this.isSameSession(session)) {
      return;
    }

    this.getBasket()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error: unknown) => {
          if (error instanceof SessionChangedError || !this.isSameSession(session)) {
            return;
          }

          console.error('Failed to load basket:', error);
        },
      });
  }

  // ========================================
  // GET BASKET
  // ========================================

  getBasket(): Observable<BasketResponse> {
    // Capture the session at method invocation.
    // Do not adopt another account on subscription.

    const session = this.synchronizeSession();

    return defer(() => {
      if (!this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      // ========================================
      // SHARE A QUEUED READ
      // ========================================

      const existing = this.pendingRead;

      if (existing && this.isSameSession(existing.session)) {
        return existing.request$;
      }

      // ========================================
      // CREATE BASKET REQUEST
      // ========================================

      const request$: Observable<BasketResponse> = this.enqueue(
        session,

        () => {
          // Only share reads that have not
          // started executing yet.

          if (this.pendingRead?.request$ === request$) {
            this.pendingRead = null;
          }

          const language = this.languageService.language();

          const languageVersion = this.languageService.languageVersion();

          return this.http
            .get<BasketResponse>(`${environment.apiBaseUrl}/basket`, {
              headers: {
                'Accept-Language': language,
              },
            })
            .pipe(
              tap((response) => {
                if (!this.isSameSession(session)) {
                  throw new SessionChangedError();
                }

                // The server response is the
                // source of truth for basket data.

                this.basket.set(response);

                // Keep controls disabled if
                // more mutations are queued.

                this.loadedLanguageVersion.set(
                  this.pendingMutationCount === 0 ? languageVersion : null,
                );
              }),
            );
        },
      ).pipe(
        finalize(() => {
          // An older request must not clear
          // a newer pending read.

          if (this.pendingRead?.request$ === request$) {
            this.pendingRead = null;
          }
        }),

        shareReplay({
          bufferSize: 1,

          refCount: false,
        }),
      );

      this.pendingRead = {
        session,

        request$,
      };

      return request$;
    });
  }

  // ========================================
  // BASKET MUTATION
  // ========================================

  private mutate<T>(operation: () => Observable<T>): Observable<T> {
    const session = this.synchronizeSession();

    return defer(() => {
      if (!this.isSameSession(session)) {
        return throwError(() => new SessionChangedError());
      }

      // ========================================
      // INVALIDATE PREVIOUS READS
      // ========================================

      this.pendingMutationCount++;

      // Any read requested after this mutation
      // must be placed after it in the queue.

      this.pendingRead = null;

      // Preserve visible basket data, but
      // mark it as requiring synchronization.

      this.loadedLanguageVersion.set(null);

      let settled = false;

      // ========================================
      // MUTATION COMPLETION
      // ========================================

      const settleMutation = (): void => {
        if (settled) {
          return;
        }

        settled = true;

        // Never modify another session's state.

        if (!this.isSameSession(session)) {
          return;
        }

        this.pendingMutationCount = Math.max(
          0,

          this.pendingMutationCount - 1,
        );

        this.loadedLanguageVersion.set(null);

        // Refresh from the server after both
        // successful and failed mutations.

        this.loadBasket();
      };

      // ========================================
      // EXECUTE MUTATION
      // ========================================

      return this.enqueue(session, operation).pipe(
        tap({
          next: () => {
            if (!this.isSameSession(session)) {
              throw new SessionChangedError();
            }

            settleMutation();
          },

          error: () => {
            settleMutation();
          },
        }),

        finalize(() => {
          settleMutation();
        }),

        // A business mutation should not stop
        // simply because the user navigated away.

        shareReplay({
          bufferSize: 1,

          refCount: false,
        }),
      );
    });
  }

  // ========================================
  // VALIDATE NUMERIC VALUES
  // ========================================

  private isPositiveInteger(value: number): boolean {
    return Number.isSafeInteger(value) && value > 0 && value <= 2147483647;
  }

  // ========================================
  // VALIDATE OPTIONAL IDS
  // ========================================

  private isOptionalIdValid(value: number | null): boolean {
    return value === null || this.isPositiveInteger(value);
  }

  // ========================================
  // VALIDATE BASKET ITEM ID
  // ========================================

  private isValidItemId(itemId: string): boolean {
    return (
      typeof itemId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId) &&
      itemId !== '00000000-0000-0000-0000-000000000000'
    );
  }

  // ========================================
  // ADD ITEM
  // ========================================

  addItem(
    eventId: number,
    sessionId: number | null,
    ticketPackageId: number | null,
    quantity: number,
    confirmedVisitorCategory: string | null = null,
  ): Observable<string> {
    if (
      !this.isPositiveInteger(eventId) ||
      !this.isOptionalIdValid(sessionId) ||
      !this.isOptionalIdValid(ticketPackageId) ||
      !this.isPositiveInteger(quantity)
    ) {
      return throwError(() => new Error('Invalid basket item information.'));
    }

    const payload = {
      eventId,

      sessionId,

      ticketPackageId,
      quantity,
      confirmedVisitorCategory,
    };

    return this.mutate(() =>
      this.http.post<string>(`${environment.apiBaseUrl}/basket/items`, payload),
    );
  }

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  updateItemQuantity(
    itemId: string,
    quantity: number,
    confirmedVisitorCategory: string | null = null,
  ): Observable<string> {
    if (!this.isValidItemId(itemId) || !this.isPositiveInteger(quantity)) {
      return throwError(() => new Error('Invalid basket item quantity.'));
    }

    const payload = {
      itemId,
      quantity,
      confirmedVisitorCategory,
    };

    return this.mutate(() =>
      this.http.put<string>(`${environment.apiBaseUrl}/basket/items/${itemId}`, payload),
    );
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  removeItem(itemId: string): Observable<void> {
    if (!this.isValidItemId(itemId)) {
      return throwError(() => new Error('Invalid basket item ID.'));
    }

    return this.mutate(() =>
      this.http.delete<void>(`${environment.apiBaseUrl}/basket/items/${itemId}`),
    );
  }

  // ========================================
  // CLEAR BASKET
  // ========================================

  clearBasket(): Observable<void> {
    return this.mutate(() => this.http.delete<void>(`${environment.apiBaseUrl}/basket`));
  }
}
