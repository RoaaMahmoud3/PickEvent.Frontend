import { Component, inject, OnInit, signal } from '@angular/core';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { FavoriteEventResponse } from '../../models/favorite.model';
import { FavoritesService } from '../../services/favorites.service';
import { FavoriteItemComponent } from '../../components/favorite-item/favorite-item.component';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [FavoriteItemComponent],
  templateUrl: './favorites-page.component.html',
  styleUrl: './favorites-page.component.css',
})
export class FavoritesPageComponent implements OnInit {
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);

  favorites = signal<FavoriteEventResponse[]>([]);

  ngOnInit(): void {
    this.loadFavorites();
  }

  removeFavorite(eventId: number): void {
    this.favoritesService.removeFavorite(eventId).subscribe({
      next: () => {
        this.favorites.update((items) => items.filter((item) => item.eventId !== eventId));

        this.feedback.remove('Event removed from your favorites', 'Favorites');
      },

      error: (error) => {
        console.error('Failed to remove favorite', error);

        this.feedback.error('Could not remove this event. Please try again.', 'Favorites');
      },
    });
  }

  private loadFavorites(): void {
    this.favoritesService.getFavorites(1, 50).subscribe({
      next: (response) => {
        this.favorites.set(response.data);
      },

      error: (error) => {
        console.error('Failed to load favorites', error);
      },
    });
  }
}
