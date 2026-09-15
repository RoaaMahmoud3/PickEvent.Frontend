import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideHeart, LucideMapPin, LucideStar } from '@lucide/angular';

import { EventResponse } from '../../models/event.model';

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

  toggleFavorite(): void {
    this.favoriteToggle.emit(this.event());
  }
}
