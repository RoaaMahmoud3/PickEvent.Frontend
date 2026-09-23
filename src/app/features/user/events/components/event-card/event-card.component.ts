import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideHeart, LucideMapPin, LucideStar } from '@lucide/angular';

import { EventResponse } from '../../models/event.model';
import { getImageUrl , handleImageError  } from '../../../../../shared/helpers/image-url.helper';
@Component({
  selector: 'app-event-card',
  standalone: true,
  imports: [LucideHeart, LucideMapPin, LucideStar, RouterLink],
  templateUrl: './event-card.component.html',
  styleUrl: './event-card.component.css',
})
export class EventCardComponent {
  readonly event = input.required<EventResponse>();
  readonly favoriteToggle = output<EventResponse>();
  
  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  toggleFavorite(): void {
    this.favoriteToggle.emit(this.event());
  }
}
