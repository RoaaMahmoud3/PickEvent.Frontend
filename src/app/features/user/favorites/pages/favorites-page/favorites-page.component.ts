import { Component, DestroyRef, effect, inject, OnDestroy, signal, untracked } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { FavoriteEventResponse } from '../../models/favorite.model';
import { FavoritesService } from '../../services/favorites.service';
import { FavoriteItemComponent } from '../../components/favorite-item/favorite-item.component';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [FavoriteItemComponent, SkeletonComponent, ErrorStateComponent],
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

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private destroyed = false;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly favorites = signal<FavoriteEventResponse[]>([]);

  readonly isLoading = signal(true);

  readonly hasError = signal(false);

  readonly removingFavoriteIds = signal<ReadonlySet<number>>(new Set<number>());

  // ========================================
  // REQUEST STATE
  // ========================================

  private readonly pageSize = 50;

  private requestId = 0;

  private favoritesSubscription?: Subscription;

  private requestedLanguageVersion: number | null = null;

  private loadedLanguageVersion: number | null = null;

  private reloadPending = false;

  // ========================================
  // LIFECYCLE & LANGUAGE
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (this.destroyed || version === this.requestedLanguageVersion) {
          return;
        }

        this.loadFavorites();
      });
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    this.cancelFavoritesRequest();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      !this.destroyed &&
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private cancelFavoritesRequest(): void {
    this.requestId++;

    this.favoritesSubscription?.unsubscribe();

    this.favoritesSubscription = undefined;
  }

  private isCurrentRequest(requestId: number, languageVersion: number): boolean {
    return (
      this.isSameSession() &&
      requestId === this.requestId &&
      languageVersion === this.languageService.languageVersion()
    );
  }

  // ========================================
  // LOAD FAVORITES
  // ========================================

  loadFavorites(): void {
    if (!this.isSameSession()) {
      this.isLoading.set(false);
      return;
    }

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.cancelFavoritesRequest();

    this.isLoading.set(true);
    this.hasError.set(false);

    // Wait until active DELETE requests finish.
    // This prevents a language refresh from racing
    // with favorite removals on this page.
    if (this.removingFavoriteIds().size > 0) {
      this.reloadPending = true;

      return;
    }

    this.reloadPending = false;

    const requestId = this.requestId;

    this.favoritesSubscription = this.favoritesService
      .getFavorites(1, this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isCurrentRequest(requestId, languageVersion)) {
            return;
          }

          this.favorites.set(response.data);

          this.loadedLanguageVersion = languageVersion;

          this.isLoading.set(false);
          this.hasError.set(false);
        },

        error: (error) => {
          if (!this.isCurrentRequest(requestId, languageVersion)) {
            return;
          }

          console.error('Failed to load favorites:', error);

          this.loadedLanguageVersion = null;

          this.isLoading.set(false);
          this.hasError.set(true);
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.isLoading() || !this.isSameSession()) {
      return;
    }

    this.loadFavorites();
  }

  // ========================================
  // REMOVE FAVORITE STATE
  // ========================================

  private startRemoving(eventId: number): void {
    this.removingFavoriteIds.update((currentIds) => {
      const nextIds = new Set(currentIds);

      nextIds.add(eventId);

      return nextIds;
    });
  }

  private finishRemoving(eventId: number): void {
    this.removingFavoriteIds.update((currentIds) => {
      const nextIds = new Set(currentIds);

      nextIds.delete(eventId);

      return nextIds;
    });

    if (!this.isSameSession() || this.removingFavoriteIds().size > 0) {
      return;
    }

    const languageChanged =
      this.requestedLanguageVersion !== this.languageService.languageVersion();

    if (this.reloadPending || languageChanged) {
      this.loadFavorites();
    }
  }

  // ========================================
  // REMOVE FAVORITE
  // ========================================

  removeFavorite(eventId: number): void {
    if (
      !this.isSameSession() ||
      this.isLoading() ||
      this.hasError() ||
      this.loadedLanguageVersion !== this.languageService.languageVersion() ||
      this.removingFavoriteIds().has(eventId)
    ) {
      return;
    }

    const exists = this.favorites().some((item) => item.eventId === eventId);

    if (!exists) {
      return;
    }

    this.startRemoving(eventId);

    // Do not cancel a business mutation simply
    // because the language changes.
    this.favoritesService.removeFavorite(eventId).subscribe({
      next: () => {
        if (!this.isSameSession()) {
          return;
        }

        this.favorites.update((items) => items.filter((item) => item.eventId !== eventId));

        this.feedback.remove(
          this.translation.t('favorites.removed'),
          this.translation.t('nav.favorites'),
        );

        this.finishRemoving(eventId);
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to remove favorite:', error);

        this.feedback.error(
          this.translation.t('favorites.removeError'),
          this.translation.t('nav.favorites'),
        );

        this.finishRemoving(eventId);
      },
    });
  }
}
