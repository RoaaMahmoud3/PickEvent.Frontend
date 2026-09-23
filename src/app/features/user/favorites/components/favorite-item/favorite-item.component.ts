import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideHeart } from '@lucide/angular';

import { FavoriteEventResponse } from '../../models/favorite.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-favorite-item',
  standalone: true,
  imports: [RouterLink, LucideHeart],
  templateUrl: './favorite-item.component.html',
  styleUrl: './favorite-item.component.css',
})
export class FavoriteItemComponent {
  readonly favorite = input.required<FavoriteEventResponse>();
  readonly remove = output<number>();

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  removeFavorite(): void {
    this.remove.emit(this.favorite().eventId);
  }
}