import { Component, inject, OnInit, signal } from '@angular/core';
import { ToastrService } from '@openng/ngx-toastr';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';
import { EventsService } from '../../../events/services/events.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';

@Component({
  selector: 'app-for-you-page',
  standalone: true,
  imports: [EventCardComponent],
  templateUrl: './for-you-page.component.html',
  styleUrl: './for-you-page.component.css',
})
export class ForYouPageComponent implements OnInit {
  private readonly eventsService = inject(EventsService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly toastrService = inject(ToastrService);

  events = signal<EventResponse[]>([]);

  ngOnInit(): void {
    this.loadRecommendedEvents();
  }

  loadRecommendedEvents(): void {
    this.eventsService.getRecommendedEvents(12).subscribe({
      next: (response) => {
        this.events.set(response);
      },
      error: (error) => {
        console.error('Recommended events error:', error);
      },
    });
  }

  toggleFavorite(event: EventResponse): void {
    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    request.subscribe({
      next: () => {
        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id ? { ...item, isFavorite: !item.isFavorite } : item,
          ),
        );

        this.toastrService.success(
          wasFavorite ? 'Event removed from your favorites' : 'Event added to your favorites',
          'Favorites',
        );
      },

      error: (error) => {
        console.error('Failed to update favorite', error);

        this.toastrService.error(
          wasFavorite
            ? 'Could not remove this event from your favorites.'
            : 'Could not add this event to your favorites.',
          'Favorites',
        );
      },
    });
  }
}
