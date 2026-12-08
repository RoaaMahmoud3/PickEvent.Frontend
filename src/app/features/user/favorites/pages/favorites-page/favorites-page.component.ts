import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnDestroy,
  signal,
  untracked,
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { catchError, finalize, Subscription, throwError } from 'rxjs';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { LanguageService, type Language } from '../../../../../core/services/language.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { FavoriteEventResponse } from '../../models/favorite.model';

import { FavoritesService } from '../../services/favorites.service';

import { FavoriteItemComponent } from '../../components/favorite-item/favorite-item.component';

// ========================================
// CACHE MODEL
// ========================================

interface FavoritesPageState {
  session: AuthSessionContext;

  language: Language;

  favorites: FavoriteEventResponse[];

  currentPage: number;

  totalPages: number;

  revision: number;

  savedAt: number;
}

// ========================================
// NAVIGATION CACHE
// ========================================

let cachedFavoritesPage: FavoritesPageState | null = null;

const FAVORITES_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-favorites-page',
  standalone: true,

  imports: [FavoriteItemComponent, SkeletonComponent, ErrorStateComponent, PaginationComponent],

  templateUrl: './favorites-page.component.html',

  styleUrl: './favorites-page.component.css',
})
export class FavoritesPageComponent implements OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly favoritesService = inject(FavoritesService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageSession = this.authService.getSessionContext();

  private destroyed = false;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly favorites = signal<FavoriteEventResponse[]>([]);

  readonly currentPage = signal(1);

  readonly totalPages = signal(1);

  readonly pageSize = 20;

  // ========================================
  // LOADING STATE
  // ========================================

  readonly isLoading = signal(true);

  readonly isRefreshing = signal(false);

  readonly hasError = signal(false);

  readonly removingFavoriteIds = signal<ReadonlySet<number>>(new Set<number>());

  private readonly loadedLanguageVersion = signal<number | null>(null);

  readonly isLanguageCurrent = computed(
    () => this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  readonly controlsDisabled = computed(
    () =>
      this.isLoading() ||
      this.isRefreshing() ||
      this.hasError() ||
      !this.isLanguageCurrent() ||
      this.removingFavoriteIds().size > 0,
  );

  // ========================================
  // REQUEST STATE
  // ========================================

  private requestId = 0;

  private favoritesSubscription?: Subscription;

  private requestedPage = 1;

  private requestedLanguageVersion = -1;

  private requestedRevision = -1;

  private resultsCurrent = false;

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    // Restore cache before the first render.

    this.restorePreviousState();

    // ========================================
    // SESSION CHANGES
    // ========================================

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.isSameSession()) {
        return;
      }

      if (cachedFavoritesPage && !this.authService.isCurrentSession(cachedFavoritesPage.session)) {
        cachedFavoritesPage = null;
      }

      this.cancelFavoritesRequest();

      this.favorites.set([]);

      this.removingFavoriteIds.set(new Set<number>());

      this.loadedLanguageVersion.set(null);

      this.resultsCurrent = false;

      this.isLoading.set(false);

      this.hasError.set(false);
    });

    // ========================================
    // LANGUAGE & FAVORITE CHANGES
    // ========================================

    effect(() => {
      const languageVersion = this.languageService.languageVersion();

      const revision = this.favoritesService.changeRevision();

      untracked(() => {
        if (!this.isActivePage()) {
          return;
        }

        if (
          languageVersion === this.requestedLanguageVersion &&
          revision === this.requestedRevision
        ) {
          return;
        }

        this.loadFavorites(this.requestedPage);
      });
    });
  }

  // ========================================
  // CLEANUP
  // ========================================

  ngOnDestroy(): void {
    this.destroyed = true;

    this.cancelFavoritesRequest();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageSession.userId !== null &&
      this.pageSession.sessionId !== null &&
      this.authService.isCurrentSession(this.pageSession)
    );
  }

  private isActivePage(): boolean {
    return !this.destroyed && this.isSameSession();
  }

  // ========================================
  // RESTORE NAVIGATION CACHE
  // ========================================

  private restorePreviousState(): boolean {
    const cached = cachedFavoritesPage;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > FAVORITES_CACHE_DURATION;

    if (expired || !this.isSameSession() || !this.authService.isCurrentSession(cached.session)) {
      cachedFavoritesPage = null;

      return false;
    }

    // Restore navigation state independently
    // of language and favorite content.

    this.currentPage.set(cached.currentPage);

    this.requestedPage = cached.currentPage;

    this.totalPages.set(cached.totalPages);

    const sameLanguage = cached.language === this.languageService.language();

    const sameRevision = cached.revision === this.favoritesService.getMutationRevision();

    if (!sameLanguage || !sameRevision) {
      return false;
    }

    this.favorites.set([...cached.favorites]);

    this.loadedLanguageVersion.set(this.languageService.languageVersion());

    this.resultsCurrent = true;

    this.isLoading.set(false);

    this.hasError.set(false);

    return true;
  }

  // ========================================
  // SAVE NAVIGATION CACHE
  // ========================================

  private saveCurrentState(): void {
    if (!this.isActivePage() || !this.resultsCurrent || !this.isLanguageCurrent()) {
      return;
    }

    cachedFavoritesPage = {
      session: this.pageSession,

      language: this.languageService.language(),

      favorites: [...this.favorites()],

      currentPage: this.currentPage(),

      totalPages: this.totalPages(),

      revision: this.favoritesService.getMutationRevision(),

      savedAt: Date.now(),
    };
  }

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private cancelFavoritesRequest(): void {
    this.requestId++;

    this.favoritesSubscription?.unsubscribe();

    this.favoritesSubscription = undefined;

    this.isRefreshing.set(false);
  }

  private isCurrentRequest(requestId: number, languageVersion: number): boolean {
    return (
      this.isActivePage() &&
      requestId === this.requestId &&
      languageVersion === this.languageService.languageVersion()
    );
  }

  // ========================================
  // PAGE OUT OF RANGE
  // ========================================

  private isPageOutOfRange(error: unknown): boolean {
    return (
      error instanceof HttpErrorResponse &&
      error.status === 400 &&
      error.error?.title === 'Favorite.PageOutOfRange'
    );
  }

  // ========================================
  // LOAD FAVORITES
  // ========================================

  loadFavorites(pageNumber = this.requestedPage): void {
    if (!this.isActivePage() || !Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.requestedRevision = this.favoritesService.getMutationRevision();

    this.cancelFavoritesRequest();

    this.requestedPage = pageNumber;

    const sameDisplayedPage =
      this.resultsCurrent && this.currentPage() === pageNumber && this.isLanguageCurrent();

    this.hasError.set(false);

    // Keep valid same-language content visible
    // while refreshing the current page.

    if (!sameDisplayedPage) {
      this.resultsCurrent = false;

      this.favorites.set([]);

      this.loadedLanguageVersion.set(null);
    }

    this.isLoading.set(!sameDisplayedPage);

    this.isRefreshing.set(sameDisplayedPage);

    const requestId = this.requestId;

    this.favoritesSubscription = this.favoritesService
      .getFavorites(pageNumber, this.pageSize)
      .pipe(
        // The last page may disappear
        // after removing its final favorite.

        catchError((error: unknown) => {
          if (
            pageNumber > 1 &&
            this.isCurrentRequest(requestId, languageVersion) &&
            this.isPageOutOfRange(error)
          ) {
            return this.favoritesService.getFavorites(1, this.pageSize);
          }

          return throwError(() => error);
        }),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          if (!this.isCurrentRequest(requestId, languageVersion)) {
            return;
          }

          this.favorites.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(Math.max(1, response.totalPages));

          this.requestedPage = response.currentPage;

          this.requestedRevision = this.favoritesService.getMutationRevision();

          this.loadedLanguageVersion.set(languageVersion);

          this.resultsCurrent = true;

          this.isLoading.set(false);

          this.isRefreshing.set(false);

          this.hasError.set(false);

          this.saveCurrentState();
        },

        error: (error: unknown) => {
          if (
            error instanceof SessionChangedError ||
            !this.isCurrentRequest(requestId, languageVersion)
          ) {
            return;
          }

          console.error('Failed to load favorites:', error);

          this.isLoading.set(false);

          this.isRefreshing.set(false);

          if (!sameDisplayedPage) {
            this.resultsCurrent = false;

            this.hasError.set(true);
          } else {
            // Preserve displayed content
            // if a background refresh fails.

            this.feedback.error(
              this.translation.t('favorites.errorMessage'),
              this.translation.t('nav.favorites'),
            );
          }
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (
      !this.isActivePage() ||
      this.isLoading() ||
      this.isRefreshing() ||
      this.removingFavoriteIds().size > 0
    ) {
      return;
    }

    this.loadFavorites(this.requestedPage);
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(page: number): void {
    if (
      !this.isActivePage() ||
      this.controlsDisabled() ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > this.totalPages() ||
      page === this.currentPage()
    ) {
      return;
    }

    this.loadFavorites(page);
  }

  // ========================================
  // REMOVAL STATE
  // ========================================

  private startRemoving(eventId: number): void {
    this.removingFavoriteIds.update((ids) => {
      const next = new Set(ids);

      next.add(eventId);

      return next;
    });
  }

  private finishRemoving(eventId: number): void {
    this.removingFavoriteIds.update((ids) => {
      const next = new Set(ids);

      next.delete(eventId);

      return next;
    });
  }

  // ========================================
  // REMOVE FAVORITE
  // ========================================

  removeFavorite(eventId: number): void {
    if (
      !this.isActivePage() ||
      this.controlsDisabled() ||
      this.favoritesService.isUpdatingFavorite(eventId)
    ) {
      return;
    }

    const exists = this.favorites().some((item) => item.eventId === eventId);

    if (!exists) {
      return;
    }

    this.cancelFavoritesRequest();

    this.startRemoving(eventId);

    this.favoritesService
      .removeFavorite(eventId)
      .pipe(
        // The Service owns the mutation.
        // The page owns its UI subscription.

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.finishRemoving(eventId);
        }),
      )
      .subscribe({
        next: () => {
          if (!this.isActivePage()) {
            return;
          }

          this.favorites.update((items) => items.filter((item) => item.eventId !== eventId));

          this.feedback.remove(
            this.translation.t('favorites.removed'),

            this.translation.t('nav.favorites'),
          );

          // Refresh page contents and pagination.
          // The Service waits for mutations to finish.

          this.loadFavorites(this.requestedPage);
        },

        error: (error: unknown) => {
          if (error instanceof SessionChangedError || !this.isActivePage()) {
            return;
          }

          console.error('Failed to remove favorite:', error);

          this.feedback.error(
            this.translation.t('favorites.removeError'),
            this.translation.t('nav.favorites'),
          );

          // Reconcile the actual server state.

          this.loadFavorites(this.requestedPage);
        },
      });
  }
}
