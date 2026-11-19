import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { LucideChevronRight } from '@lucide/angular';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { CategoriesService } from '../../../categories/services/categories.service';
import { CategoryResponse } from '../../../categories/models/category.model';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';
import { EventsService } from '../../../events/services/events.service';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';
import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

interface ExplorePageState {
  userId: number;
  sessionVersion: number;

  heroEvents: EventResponse[];
  recommendedEvents: EventResponse[];
  recommendationBatchId: string | null;
  exploreEvents: EventResponse[];
  categories: CategoryResponse[];

  activeHeroIndex: number;
  activeRecommendedPage: number;
  activeExplorePage: number;

  savedAt: number;
}

// Temporary in-memory cache.
// No access or refresh tokens are stored.
let cachedExploreState: ExplorePageState | null = null;

const EXPLORE_CACHE_DURATION = 15 * 60 * 1000;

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

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  // Identify the login session that opened Explore.
  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private heroInterval?: ReturnType<typeof setInterval>;
  private recommendedInterval?: ReturnType<typeof setInterval>;
  private exploreInterval?: ReturnType<typeof setInterval>;

  private readonly updatingFavoriteIds = new Set<number>();

  // Track successful initial loads.
  // Empty API results are valid, but failed
  // requests should not be cached as success.
  private heroLoaded = false;
  private recommendedLoaded = false;
  private exploreLoaded = false;
  private categoriesLoaded = false;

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

  ngOnInit(): void {
    // Restore the previous Explore content instantly.
    // This also helps Angular restore scroll position
    // without waiting for four new API responses.
    if (this.restorePreviousState()) {
      this.startHeroAutoSlide();
      this.startRecommendedAutoSlide();
      this.startExploreAutoSlide();
      return;
    }

    this.loadHeroEvents();
    this.loadRecommendedEvents();
    this.loadExploreEvents();
    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.stopHeroAutoSlide();
    this.stopRecommendedAutoSlide();
    this.stopExploreAutoSlide();

    this.saveCurrentState();
  }

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  private isFullyLoaded(): boolean {
    return this.heroLoaded && this.recommendedLoaded && this.exploreLoaded && this.categoriesLoaded;
  }

  private restorePreviousState(): boolean {
    const cached = cachedExploreState;

    if (!cached) {
      return false;
    }

    const isExpired = Date.now() - cached.savedAt > EXPLORE_CACHE_DURATION;

    const isValid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      !isExpired;

    if (!isValid) {
      cachedExploreState = null;
      return false;
    }

    this.heroEvents.set([...cached.heroEvents]);

    this.recommendedEvents.set([...cached.recommendedEvents]);

    this.recommendationBatchId.set(cached.recommendationBatchId);

    this.exploreEvents.set([...cached.exploreEvents]);

    this.categories.set([...cached.categories]);

    // Restore the carousel positions.
    // Clamp indices in case a saved array is empty.
    this.activeHeroIndex.set(this.clampIndex(cached.activeHeroIndex, cached.heroEvents.length));

    this.activeRecommendedPage.set(
      this.clampIndex(cached.activeRecommendedPage, this.recommendedPages().length),
    );

    this.activeExplorePage.set(
      this.clampIndex(cached.activeExplorePage, this.explorePages().length),
    );

    this.heroLoaded = true;
    this.recommendedLoaded = true;
    this.exploreLoaded = true;
    this.categoriesLoaded = true;

    return true;
  }

  private saveCurrentState(): void {
    // Do not save data from another session
    // or an incomplete/failed initial load.
    if (!this.isSameSession() || this.pageUserId === null || !this.isFullyLoaded()) {
      return;
    }

    cachedExploreState = {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,

      heroEvents: [...this.heroEvents()],

      recommendedEvents: [...this.recommendedEvents()],

      recommendationBatchId: this.recommendationBatchId(),

      exploreEvents: [...this.exploreEvents()],

      categories: [...this.categories()],

      activeHeroIndex: this.activeHeroIndex(),

      activeRecommendedPage: this.activeRecommendedPage(),

      activeExplorePage: this.activeExplorePage(),

      savedAt: Date.now(),
    };
  }

  private clampIndex(index: number, length: number): number {
    if (length === 0) {
      return 0;
    }

    return Math.max(0, Math.min(index, length - 1));
  }

  // ------------------------------------
  // CAROUSEL CONTROLS
  // ------------------------------------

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

  // ------------------------------------
  // FAVORITES
  // ------------------------------------

  toggleFavorite(event: EventResponse): void {
    if (this.updatingFavoriteIds.has(event.id)) {
      return;
    }

    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.updatingFavoriteIds.add(event.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        if (!this.isSameSession()) {
          this.updatingFavoriteIds.delete(event.id);
          return;
        }

        this.updateFavoriteState(event.id, !wasFavorite);

        this.updatingFavoriteIds.delete(event.id);

        this.saveCurrentState();

        if (wasFavorite) {
          this.feedback.remove('Event removed from your favorites', 'Favorites');
        } else {
          this.feedback.success('Event added to your favorites', 'Favorites');
        }
      },

      error: (error) => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to update favorite', error);

        this.feedback.error('Could not update your favorites. Please try again.', 'Favorites');
      },
    });
  }

  // ------------------------------------
  // INITIAL DATA LOADING
  // ------------------------------------

  private loadHeroEvents(): void {
    this.eventsService
      .getEvents({
        pageNumber: 1,
        pageSize: 4,
        sort: 'newest',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          this.heroEvents.set(response.data);
          this.activeHeroIndex.set(0);

          this.heroLoaded = true;

          this.startHeroAutoSlide();
          this.saveCurrentState();
        },

        error: (error) => {
          console.error('Failed to load hero events', error);
        },
      });
  }

  private loadRecommendedEvents(): void {
    this.recommendationsService
      .generateRecommendations({
        pageSize: 5,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          this.recommendationBatchId.set(response.batchId);

          this.recommendedEvents.set(response.events);

          this.activeRecommendedPage.set(0);

          this.recommendedLoaded = true;

          this.startRecommendedAutoSlide();
          this.saveCurrentState();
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
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          this.exploreEvents.set(response.data);

          this.activeExplorePage.set(0);

          this.exploreLoaded = true;

          this.startExploreAutoSlide();
          this.saveCurrentState();
        },

        error: (error) => {
          console.error('Failed to load explore events', error);
        },
      });
  }

  private loadCategories(): void {
    this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          this.categories.set(response.slice(0, 6));

          this.categoriesLoaded = true;

          this.saveCurrentState();
        },

        error: (error) => {
          console.error('Failed to load categories', error);
        },
      });
  }

  // ------------------------------------
  // AUTO SLIDE
  // ------------------------------------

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

  // ------------------------------------
  // HELPERS
  // ------------------------------------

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
