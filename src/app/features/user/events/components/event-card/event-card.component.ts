import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  LucideHeart,
  LucideMapPin,
  LucideStar
} from '@lucide/angular';

import { EventResponse } from '../../models/event.model';

@Component({
  selector: 'app-event-card',
  standalone: true,
  imports: [
    LucideHeart,
    LucideMapPin,
    LucideStar,
    RouterLink
  ],
  templateUrl: './event-card.component.html',
  styleUrl: './event-card.component.css'
})
export class EventCardComponent {
  @Input({ required: true }) event!: EventResponse;

  @Output() favoriteToggle = new EventEmitter<EventResponse>();

  toggleFavorite(): void {
    this.favoriteToggle.emit(this.event);
  }
}