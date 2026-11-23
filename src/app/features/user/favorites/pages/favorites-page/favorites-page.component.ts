import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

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
export class FavoritesPageComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly favorites = signal<FavoriteEventResponse[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  private readonly removingFavoriteIds = new Set<number>();

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadFavorites();
  }

  // ========================================
  // LOAD FAVORITES
  // ========================================

  loadFavorites(): void {
    if (this.isLoading() && this.errorMessage() === null && this.favorites().length > 0) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.favoritesService
      .getFavorites(1, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.favorites.set(response.data);
          this.isLoading.set(false);
        },

        error: (error) => {
          console.error('Failed to load favorites', error);

          this.isLoading.set(false);
          this.errorMessage.set('Could not load your favorites. Please try again.');
        },
      });
  }

  // ========================================
  // REMOVE FAVORITE
  // ========================================

  removeFavorite(eventId: number): void {
    if (this.removingFavoriteIds.has(eventId)) {
      return;
    }

    this.removingFavoriteIds.add(eventId);

    this.favoritesService
      .removeFavorite(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.favorites.update((items) => items.filter((item) => item.eventId !== eventId));

          this.removingFavoriteIds.delete(eventId);

          this.feedback.remove('Event removed from your favorites', 'Favorites');
        },

        error: (error) => {
          console.error('Failed to remove favorite', error);

          this.removingFavoriteIds.delete(eventId);

          this.feedback.error('Could not remove this event. Please try again.', 'Favorites');
        },
      });
  }
}
