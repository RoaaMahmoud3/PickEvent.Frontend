import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RouterLink } from '@angular/router';

import { LucideChevronRight } from '@lucide/angular';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { CategoriesService } from '../../../categories/services/categories.service';

import { CategoryResponse } from '../../../categories/models/category.model';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';

import { EventResponse } from '../../../events/models/event.model';

import { EventsService } from '../../../events/services/events.service';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';

import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { EventDisplayService } from '../../../events/services/event-display.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { PlannerHeroComponent } from '../../../day-planner/components/planner-hero/planner-hero.component';

// ========================================
// CACHE MODEL
// ========================================
interface ExplorePageState {
  userId: number;
  sessionVersion: number;

  recommendedEvents: EventResponse[];
  recommendationBatchId: string | null;
  exploreEvents: EventResponse[];
  categories: CategoryResponse[];

  activeRecommendedPage: number;
  activeExplorePage: number;

  recommendedFavoriteRevision: number;
  exploreFavoriteRevision: number;

  savedAt: number;
}

// ========================================
// SESSION CACHE
// ========================================

// In-memory cache only; no authentication tokens stored.

let cachedExploreState: ExplorePageState | null = null;

const EXPLORE_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-explore-page',
  standalone: true,
  imports: [
    RouterLink,
    EventCardComponent,
    LucideChevronRight,
    RecommendationImpressionDirective,
    SkeletonComponent,
    ErrorStateComponent,
    PlannerHeroComponent,
  ],
  templateUrl: './explore-page.component.html',
  styleUrl: './explore-page.component.css',
})
export class ExplorePageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly eventsService = inject(EventsService);

  private readonly categoriesService = inject(CategoriesService);

  private readonly favoritesService = inject(FavoritesService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly recommendationsService = inject(RecommendationsService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly display = inject(EventDisplayService);

  // ========================================
  // SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private readonly updatingFavoriteIds = new Set<number>();

  private recommendedFavoriteRevision = 0;

  private exploreFavoriteRevision = 0;

  // ========================================
  // CAROUSEL TIMERS
  // ========================================

  private recommendedInterval?: ReturnType<typeof setInterval>;

  private exploreInterval?: ReturnType<typeof setInterval>;

  // ========================================
  // LOADING STATUS
  // ========================================

  private recommendedLoaded = false;

  private exploreLoaded = false;

  private categoriesLoaded = false;

  readonly isRecommendedLoading = signal(true);

  readonly isExploreLoading = signal(true);

  readonly isCategoriesLoading = signal(true);

  readonly recommendedError = signal<TranslationKey | null>(null);

  readonly exploreError = signal<TranslationKey | null>(null);

  readonly categoriesError = signal<TranslationKey | null>(null);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly recommendedEvents = signal<EventResponse[]>([]);

  readonly recommendationBatchId = signal<string | null>(null);

  readonly exploreEvents = signal<EventResponse[]>([]);

  readonly categories = signal<CategoryResponse[]>([]);

  readonly activeRecommendedPage = signal(0);

  readonly activeExplorePage = signal(0);

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  readonly recommendedPages = computed(() => this.chunkEvents(this.recommendedEvents(), 3));

  readonly explorePages = computed(() => this.chunkEvents(this.exploreEvents(), 3));

  // ========================================
  // LIFECYCLE
  // ========================================

  constructor() {
    effect(() => {
      this.favoritesService.changeRevision();

      untracked(() => {
        if (!this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();
      });
    });
  }

  ngOnInit(): void {
    if (this.restorePreviousState()) {
      this.startRecommendedAutoSlide();

      this.startExploreAutoSlide();

      return;
    }

    this.loadRecommendedEvents();

    this.loadExploreEvents();

    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.stopRecommendedAutoSlide();

    this.stopExploreAutoSlide();

    this.saveCurrentState();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // CACHE
  // ========================================

  private isFullyLoaded(): boolean {
    return this.recommendedLoaded && this.exploreLoaded && this.categoriesLoaded;
  }

  private restorePreviousState(): boolean {
    const cached = cachedExploreState;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > EXPLORE_CACHE_DURATION;

    const valid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      !expired;

    if (!valid) {
      cachedExploreState = null;

      return false;
    }

    this.recommendedEvents.set(
      this.favoritesService.reconcileEvents(
        cached.recommendedEvents,
        cached.recommendedFavoriteRevision,
      ),
    );

    this.exploreEvents.set(
      this.favoritesService.reconcileEvents(cached.exploreEvents, cached.exploreFavoriteRevision),
    );

    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.recommendedFavoriteRevision = favoriteRevision;

    this.exploreFavoriteRevision = favoriteRevision;

    this.recommendationBatchId.set(cached.recommendationBatchId);

    this.categories.set([...cached.categories]);

    this.activeRecommendedPage.set(
      this.clampIndex(cached.activeRecommendedPage, this.recommendedPages().length),
    );

    this.activeExplorePage.set(
      this.clampIndex(cached.activeExplorePage, this.explorePages().length),
    );

    this.recommendedLoaded = true;

    this.exploreLoaded = true;

    this.categoriesLoaded = true;

    this.isRecommendedLoading.set(false);

    this.isExploreLoading.set(false);

    this.isCategoriesLoading.set(false);

    this.recommendedError.set(null);

    this.exploreError.set(null);

    this.categoriesError.set(null);

    return true;
  }

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null || !this.isFullyLoaded()) {
      return;
    }

    this.reconcileFavoriteState();

    cachedExploreState = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      recommendedEvents: [...this.recommendedEvents()],

      recommendationBatchId: this.recommendationBatchId(),

      exploreEvents: [...this.exploreEvents()],

      categories: [...this.categories()],

      activeRecommendedPage: this.activeRecommendedPage(),

      activeExplorePage: this.activeExplorePage(),

      recommendedFavoriteRevision: this.recommendedFavoriteRevision,

      exploreFavoriteRevision: this.exploreFavoriteRevision,

      savedAt: Date.now(),
    };
  }

  private clampIndex(index: number, length: number): number {
    if (length === 0) {
      return 0;
    }

    return Math.max(0, Math.min(index, length - 1));
  }

  // ========================================
  // CAROUSEL CONTROLS
  // ========================================
  setRecommendedPage(index: number): void {
    this.activeRecommendedPage.set(index);

    this.startRecommendedAutoSlide();
  }

  setExplorePage(index: number): void {
    this.activeExplorePage.set(index);

    this.startExploreAutoSlide();
  }

  // ========================================
  // FAVORITES
  // ========================================

  toggleFavorite(event: EventResponse): void {
    if (
      !this.isSameSession() ||
      this.updatingFavoriteIds.has(event.id) ||
      this.favoritesService.isUpdatingFavorite(event.id)
    ) {
      return;
    }

    this.reconcileFavoriteState();

    const currentEvent = [...this.recommendedEvents(), ...this.exploreEvents()].find(
      (item) => item.id === event.id,
    );

    if (!currentEvent) {
      return;
    }

    const wasFavorite = currentEvent.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.updatingFavoriteIds.add(event.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();

        this.saveCurrentState();

        const title = this.translation.t('nav.favorites');

        if (wasFavorite) {
          this.feedback.remove(this.translation.t('favorites.removed'), title);
        } else {
          this.feedback.success(this.translation.t('favorites.added'), title);
        }
      },

      error: (error) => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to update favorite:', error);

        this.feedback.error(
          this.translation.t(wasFavorite ? 'favorites.removeError' : 'favorites.addError'),
          this.translation.t('nav.favorites'),
        );
      },
    });
  }

  private reconcileFavoriteState(): void {
    this.recommendedEvents.set(
      this.favoritesService.reconcileEvents(
        this.recommendedEvents(),
        this.recommendedFavoriteRevision,
      ),
    );

    this.exploreEvents.set(
      this.favoritesService.reconcileEvents(this.exploreEvents(), this.exploreFavoriteRevision),
    );

    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.recommendedFavoriteRevision = favoriteRevision;

    this.exploreFavoriteRevision = favoriteRevision;
  }

  // ========================================
  // RECOMMENDATIONS API
  // ========================================

  loadRecommendedEvents(): void {
    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.isRecommendedLoading.set(true);

    this.recommendedError.set(null);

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

          this.recommendedEvents.set(
            this.favoritesService.reconcileEvents(response.events, favoriteRevision),
          );

          this.recommendedFavoriteRevision = this.favoritesService.getMutationRevision();

          this.activeRecommendedPage.set(0);

          this.recommendedLoaded = true;

          this.isRecommendedLoading.set(false);

          this.startRecommendedAutoSlide();

          this.saveCurrentState();
        },

        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          console.error('Failed to load recommended events', error);

          this.recommendationBatchId.set(null);

          this.recommendedEvents.set([]);

          this.isRecommendedLoading.set(false);

          this.recommendedError.set('explore.recommendationsError');
        },
      });
  }

  // ========================================
  // EXPLORE EVENTS API
  // ========================================

  loadExploreEvents(): void {
    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.isExploreLoading.set(true);

    this.exploreError.set(null);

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

          this.exploreEvents.set(
            this.favoritesService.reconcileEvents(response.data, favoriteRevision),
          );

          this.exploreFavoriteRevision = this.favoritesService.getMutationRevision();

          this.activeExplorePage.set(0);

          this.exploreLoaded = true;

          this.isExploreLoading.set(false);

          this.startExploreAutoSlide();

          this.saveCurrentState();
        },

        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          console.error('Failed to load explore events', error);

          this.isExploreLoading.set(false);

          this.exploreError.set('explore.eventsError');
        },
      });
  }

  // ========================================
  // CATEGORIES API
  // ========================================

  loadCategories(): void {
    this.isCategoriesLoading.set(true);

    this.categoriesError.set(null);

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

          this.isCategoriesLoading.set(false);

          this.saveCurrentState();
        },

        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          console.error('Failed to load categories', error);

          this.isCategoriesLoading.set(false);

          this.categoriesError.set('categories.errorMessage');
        },
      });
  }

  // ========================================
  // AUTO SLIDE
  // ========================================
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

  // ========================================
  // HELPERS
  // ========================================

  private chunkEvents(events: EventResponse[], size: number): EventResponse[][] {
    const chunks: EventResponse[][] = [];

    for (let index = 0; index < events.length; index += size) {
      chunks.push(events.slice(index, index + size));
    }

    return chunks;
  }
}
