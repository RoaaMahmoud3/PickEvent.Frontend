import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LucideChevronRight } from '@lucide/angular';

import { CategoriesService } from '../../../categories/services/categories.service';
import { CategoryResponse } from '../../../categories/models/category.model';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';
import { EventsService } from '../../../events/services/events.service';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';
import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

@Component({
  selector: 'app-explore-page',
  standalone: true,
  imports: [RouterLink, EventCardComponent, LucideChevronRight, RecommendationImpressionDirective],
  templateUrl: './explore-page.component.html',
  styleUrl: './explore-page.component.css',
})
export class ExplorePageComponent implements OnInit, OnDestroy {
  private readonly eventsService = inject(EventsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly recommendationsService = inject(RecommendationsService);

  private heroInterval?: ReturnType<typeof setInterval>;
  private recommendedInterval?: ReturnType<typeof setInterval>;
  private exploreInterval?: ReturnType<typeof setInterval>;

  readonly heroEvents = signal<EventResponse[]>([]);
  readonly recommendedEvents = signal<EventResponse[]>([]);
  readonly recommendationBatchId = signal<string | null>(null);
  readonly exploreEvents = signal<EventResponse[]>([]);
  readonly categories = signal<CategoryResponse[]>([]);

  readonly activeHeroIndex = signal(0);
  readonly activeRecommendedPage = signal(0);
  readonly activeExplorePage = signal(0);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  readonly recommendedPages = computed(() => this.chunkEvents(this.recommendedEvents(), 3));

  readonly explorePages = computed(() => this.chunkEvents(this.exploreEvents(), 3));

  private readonly updatingFavoriteIds = new Set<number>();

  ngOnInit(): void {
    this.loadHeroEvents();
    this.loadRecommendedEvents();
    this.loadExploreEvents();
    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.stopHeroAutoSlide();
    this.stopRecommendedAutoSlide();
    this.stopExploreAutoSlide();
  }

  setHero(index: number): void {
    this.activeHeroIndex.set(index);
    this.startHeroAutoSlide();
  }

  setRecommendedPage(index: number): void {
    this.activeRecommendedPage.set(index);
    this.startRecommendedAutoSlide();
  }

  setExplorePage(index: number): void {
    this.activeExplorePage.set(index);
    this.startExploreAutoSlide();
  }

  toggleFavorite(event: EventResponse): void {
    if (this.updatingFavoriteIds.has(event.id)) {
      return;
    }

    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.updatingFavoriteIds.add(event.id);

    request.subscribe({
      next: () => {
        this.updateFavoriteState(event.id, !wasFavorite);
        this.updatingFavoriteIds.delete(event.id);

        if (wasFavorite) {
          this.feedback.remove('Event removed from your favorites', 'Favorites');
        } else {
          this.feedback.success('Event added to your favorites', 'Favorites');
        }
      },

      error: (error) => {
        console.error('Failed to update favorite', error);
        this.updatingFavoriteIds.delete(event.id);

        this.feedback.error('Could not update your favorites. Please try again.', 'Favorites');
      },
    });
  }

  private loadHeroEvents(): void {
    this.eventsService
      .getEvents({
        pageNumber: 1,
        pageSize: 4,
        sort: 'newest',
      })
      .subscribe({
        next: (response) => {
          this.heroEvents.set(response.data);
          this.activeHeroIndex.set(0);

          this.startHeroAutoSlide();
        },
        error: (error) => {
          console.error('Failed to load hero events', error);
        },
      });
  }

  private loadRecommendedEvents(): void {
    this.recommendationsService.generateRecommendations({ pageSize: 5 }).subscribe({
      next: (response) => {
        this.recommendationBatchId.set(response.batchId);
        this.recommendedEvents.set(response.events);
        this.activeRecommendedPage.set(0);

        this.startRecommendedAutoSlide();
      },

      error: (error) => {
        console.error('Failed to load recommended events', error);

        this.recommendationBatchId.set(null);
        this.recommendedEvents.set([]);
      },
    });
  }

  private loadExploreEvents(): void {
    this.eventsService
      .getEvents({
        pageNumber: 1,
        pageSize: 5,
        sort: 'newest',
      })
      .subscribe({
        next: (response) => {
          this.exploreEvents.set(response.data);
          this.activeExplorePage.set(0);

          this.startExploreAutoSlide();
        },
        error: (error) => {
          console.error('Failed to load explore events', error);
        },
      });
  }

  private loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response.slice(0, 6));
      },
      error: (error) => {
        console.error('Failed to load categories', error);
      },
    });
  }

  private startHeroAutoSlide(): void {
    this.stopHeroAutoSlide();

    if (this.heroEvents().length <= 1) {
      return;
    }

    this.heroInterval = setInterval(() => {
      const total = this.heroEvents().length;

      this.activeHeroIndex.update((index) => (index + 1) % total);
    }, 2300);
  }

  private stopHeroAutoSlide(): void {
    if (this.heroInterval) {
      clearInterval(this.heroInterval);
      this.heroInterval = undefined;
    }
  }

  private startRecommendedAutoSlide(): void {
    this.stopRecommendedAutoSlide();

    if (this.recommendedPages().length <= 1) {
      return;
    }

    this.recommendedInterval = setInterval(() => {
      const total = this.recommendedPages().length;

      this.activeRecommendedPage.update((index) => (index + 1) % total);
    }, 5000);
  }

  private stopRecommendedAutoSlide(): void {
    if (this.recommendedInterval) {
      clearInterval(this.recommendedInterval);
      this.recommendedInterval = undefined;
    }
  }

  private startExploreAutoSlide(): void {
    this.stopExploreAutoSlide();

    if (this.explorePages().length <= 1) {
      return;
    }

    this.exploreInterval = setInterval(() => {
      const total = this.explorePages().length;

      this.activeExplorePage.update((index) => (index + 1) % total);
    }, 5000);
  }

  private stopExploreAutoSlide(): void {
    if (this.exploreInterval) {
      clearInterval(this.exploreInterval);
      this.exploreInterval = undefined;
    }
  }

  private chunkEvents(events: EventResponse[], size: number): EventResponse[][] {
    const chunks: EventResponse[][] = [];

    for (let index = 0; index < events.length; index += size) {
      chunks.push(events.slice(index, index + size));
    }

    return chunks;
  }

  private updateFavoriteState(eventId: number, isFavorite: boolean): void {
    this.recommendedEvents.update((events) =>
      events.map((event) => (event.id === eventId ? { ...event, isFavorite } : event)),
    );

    this.exploreEvents.update((events) =>
      events.map((event) => (event.id === eventId ? { ...event, isFavorite } : event)),
    );

    this.heroEvents.update((events) =>
      events.map((event) => (event.id === eventId ? { ...event, isFavorite } : event)),
    );
  }
}
