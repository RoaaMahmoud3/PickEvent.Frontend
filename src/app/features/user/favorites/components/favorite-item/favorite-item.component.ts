import { Component, computed, inject, input, output } from '@angular/core';

import { RouterLink } from '@angular/router';
import { LucideHeart } from '@lucide/angular';

import { FavoriteEventResponse } from '../../models/favorite.model';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-favorite-item',
  standalone: true,
  imports: [RouterLink, LucideHeart],
  templateUrl: './favorite-item.component.html',
  styleUrl: './favorite-item.component.css',
})
export class FavoriteItemComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly favorite = input.required<FavoriteEventResponse>();

  readonly isRemoving = input(false);

  readonly remove = output<number>();

  // ========================================
  // LOCALIZED DISPLAY
  // ========================================

  readonly displayTitle = computed(() => {
    const favorite = this.favorite();

    return favorite.displayTitle?.trim() || favorite.title;
  });

  readonly displayPrice = computed(() => {
    const favorite = this.favorite();

    return this.localeFormat.formatCurrency(favorite.price, favorite.currency);
  });

  readonly availabilityLabel = computed(() =>
    this.translation.t(
      this.favorite().isAvailable ? 'favorites.available' : 'favorites.unavailable',
    ),
  );

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // FAVORITE ACTION
  // ========================================

  removeFavorite(): void {
    if (this.isRemoving()) {
      return;
    }

    this.remove.emit(this.favorite().eventId);
  }
}
