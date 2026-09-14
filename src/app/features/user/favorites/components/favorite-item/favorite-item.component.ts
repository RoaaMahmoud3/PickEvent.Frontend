import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideHeart } from '@lucide/angular';

import { FavoriteEventResponse } from '../../models/favorite.model';

@Component({
  selector: 'app-favorite-item',
  standalone: true,
  imports: [RouterLink, LucideHeart],
  templateUrl: './favorite-item.component.html',
  styleUrl: './favorite-item.component.css',
})
export class FavoriteItemComponent {
  @Input({ required: true }) favorite!: FavoriteEventResponse;

  @Output() remove = new EventEmitter<number>();

  removeFavorite(): void {
    this.remove.emit(this.favorite.eventId);
  }
}