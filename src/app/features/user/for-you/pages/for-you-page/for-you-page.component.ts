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

import {
  LucideChevronDown,
  LucideCoffee,
  LucideHeart,
  LucideLaugh,
  LucidePalette,
  LucideRefreshCw,
  LucideRocket,
  LucideSparkles,
  LucideUsers,
  LucideX,
  LucideZap,
} from '@lucide/angular';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';

import { EventResponse } from '../../../events/models/event.model';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

import {
  RecommendationExplanationResponse,
  RecommendationMood,
} from '../../../recommendations/models/recommendation.model';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';

import { RecommendationDisplayService } from '../../../recommendations/services/recommendation-display.service';

// ========================================
// PAGE MODELS
// ========================================

interface MoodOption {
  label: TranslationKey;
  value: RecommendationMood | null;
  tone: string;
}

interface ForYouPageState {
  userId: number;
  sessionVersion: number;

  events: EventResponse[];
  explanations: RecommendationExplanationResponse[];

  batchId: string;

  selectedMood: RecommendationMood | null;

  openedReasonEventId: number | null;

  favoriteRevision: number;

  savedAt: number;
}

// ========================================
// SESSION CACHE
// ========================================

let cachedForYouState: ForYouPageState | null = null;

const FOR_YOU_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-for-you-page',
  standalone: true,
  imports: [
    RouterLink,
    EventCardComponent,
    RecommendationImpressionDirective,
    SkeletonComponent,
    ErrorStateComponent,
    LucideChevronDown,
    LucideCoffee,
    LucideHeart,
    LucideLaugh,
    LucidePalette,
    LucideRefreshCw,
    LucideRocket,
    LucideSparkles,
    LucideUsers,
    LucideX,
    LucideZap,
  ],
  templateUrl: './for-you-page.component.html',
  styleUrl: './for-you-page.component.css',
})
export class ForYouPageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly recommendationsService = inject(RecommendationsService);

  private readonly favoritesService = inject(FavoritesService);

  private readonly authService = inject(AuthService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly recommendationDisplay = inject(RecommendationDisplayService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly display = inject(EventDisplayService);

  // ========================================
  // SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private readonly updatingFavoriteIds = new Set<number>();

  private feedFavoriteRevision = 0;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  readonly events = signal<EventResponse[]>([]);

  readonly explanations = signal<RecommendationExplanationResponse[]>([]);

  readonly batchId = signal<string | null>(null);

  readonly selectedMood = signal<RecommendationMood | null>(null);

  readonly openedReasonEventId = signal<number | null>(null);

  readonly isMoodMenuOpen = signal(false);

  readonly isLoading = signal(false);

  readonly errorMessage = signal<TranslationKey | null>(null);

  readonly pageSize = 12;

  // ========================================
  // MOOD OPTIONS
  // ========================================

  readonly moodOptions: MoodOption[] = [
    {
      label: 'forYou.mood.default',
      value: null,
      tone: 'orange',
    },
    {
      label: 'forYou.mood.laughAndChill',
      value: 'LaughAndChill',
      tone: 'yellow',
    },
    {
      label: 'forYou.mood.liveEnergy',
      value: 'LiveEnergy',
      tone: 'red',
    },
    {
      label: 'forYou.mood.creative',
      value: 'CreativeMood',
      tone: 'purple',
    },
    {
      label: 'forYou.mood.adventure',
      value: 'AdventureMode',
      tone: 'green',
    },
    {
      label: 'forYou.mood.calmAndCozy',
      value: 'CalmAndCozy',
      tone: 'sage',
    },
    {
      label: 'forYou.mood.familyTime',
      value: 'FamilyTime',
      tone: 'blue',
    },
    {
      label: 'forYou.mood.dateNight',
      value: 'DateNight',
      tone: 'rose',
    },
    {
      label: 'forYou.mood.surpriseMe',
      value: 'SurpriseMe',
      tone: 'peach',
    },
  ];

  readonly selectedMoodOption = computed(
    () =>
      this.moodOptions.find((option) => option.value === this.selectedMood()) ??
      this.moodOptions[0],
  );

  readonly explanationsByEventId = computed(
    () =>
      new Map<number, string[]>(
        this.explanations().map((explanation) => [
          explanation.eventId,
          this.recommendationDisplay.reasons(explanation),
        ]),
      ),
  );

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
      return;
    }

    this.loadRecommendations();
  }

  ngOnDestroy(): void {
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

  private restorePreviousState(): boolean {
    const cached = cachedForYouState;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > FOR_YOU_CACHE_DURATION;

    const valid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      cached.batchId.length > 0 &&
      cached.events.length > 0 &&
      !expired;

    if (!valid) {
      cachedForYouState = null;

      return false;
    }

    this.events.set(this.favoritesService.reconcileEvents(cached.events, cached.favoriteRevision));

    this.feedFavoriteRevision = this.favoritesService.getMutationRevision();

    this.explanations.set([...cached.explanations]);

    this.batchId.set(cached.batchId);

    this.selectedMood.set(cached.selectedMood);

    this.openedReasonEventId.set(cached.openedReasonEventId);

    this.isMoodMenuOpen.set(false);

    this.isLoading.set(false);

    this.errorMessage.set(null);

    return true;
  }

  private saveCurrentState(): void {
    const currentBatchId = this.batchId();

    if (
      !this.isSameSession() ||
      this.pageUserId === null ||
      !currentBatchId ||
      this.events().length === 0
    ) {
      return;
    }

    const events = this.favoritesService.reconcileEvents(this.events(), this.feedFavoriteRevision);

    this.events.set(events);

    this.feedFavoriteRevision = this.favoritesService.getMutationRevision();

    cachedForYouState = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      events: [...events],

      explanations: [...this.explanations()],

      batchId: currentBatchId,

      selectedMood: this.selectedMood(),

      openedReasonEventId: this.openedReasonEventId(),

      favoriteRevision: this.feedFavoriteRevision,

      savedAt: Date.now(),
    };
  }

  private clearCachedState(): void {
    cachedForYouState = null;
  }

  // ========================================
  // RECOMMENDATIONS
  // ========================================

  loadRecommendations(): void {
    this.requestRecommendations(this.selectedMood(), null);
  }

  selectMood(mood: RecommendationMood | null): void {
    if (this.selectedMood() === mood || this.isLoading()) {
      return;
    }

    this.requestRecommendations(mood, null);
  }

  toggleMoodMenu(): void {
    if (this.isLoading()) {
      return;
    }

    this.isMoodMenuOpen.update((open) => !open);
  }

  closeMoodMenu(): void {
    this.isMoodMenuOpen.set(false);
  }

  selectMoodFromMenu(mood: RecommendationMood | null): void {
    this.closeMoodMenu();

    this.selectMood(mood);
  }

  clearMood(): void {
    this.closeMoodMenu();

    this.selectMood(null);
  }

  refreshRecommendations(): void {
    if (this.isLoading()) {
      return;
    }

    this.requestRecommendations(this.selectedMood(), this.batchId());
  }

  // ========================================
  // EXPLANATIONS
  // ========================================

  getReasons(eventId: number): string[] {
    return this.explanationsByEventId().get(eventId) ?? [];
  }

  toggleRecommendationReason(eventId: number): void {
    this.openedReasonEventId.update((currentId) => (currentId === eventId ? null : eventId));
  }

  isRecommendationReasonOpen(eventId: number): boolean {
    return this.openedReasonEventId() === eventId;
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

    const currentEvent = this.events().find((item) => item.id === event.id);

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

  // ========================================
  // REACTIVE FAVORITE SYNCHRONIZATION
  // ========================================

  private reconcileFavoriteState(): void {
    if (!this.isSameSession()) {
      return;
    }

    this.events.set(
      this.favoritesService.reconcileEvents(this.events(), this.feedFavoriteRevision),
    );

    this.feedFavoriteRevision = this.favoritesService.getMutationRevision();
  }

  // ========================================
  // API REQUEST
  // ========================================

  private requestRecommendations(
    mood: RecommendationMood | null,
    previousBatchId: string | null,
  ): void {
    if (this.isLoading() || !this.isSameSession()) {
      return;
    }

    const hasExistingFeed = this.batchId() !== null && this.events().length > 0;

    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.isLoading.set(true);

    this.errorMessage.set(null);

    this.openedReasonEventId.set(null);

    this.recommendationsService
      .generateRecommendations({
        pageSize: this.pageSize,
        mood,
        previousBatchId,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            this.isLoading.set(false);

            return;
          }

          const events = this.favoritesService.reconcileEvents(response.events, favoriteRevision);

          this.feedFavoriteRevision = this.favoritesService.getMutationRevision();

          this.selectedMood.set(mood);

          this.batchId.set(response.batchId);

          this.events.set(events);

          this.explanations.set(response.explanations);

          this.isLoading.set(false);

          if (events.length === 0) {
            this.clearCachedState();
          } else {
            this.saveCurrentState();
          }
        },

        error: (error) => {
          if (!this.isSameSession()) {
            this.isLoading.set(false);

            return;
          }

          console.error('Failed to load recommendations', error);

          if (hasExistingFeed) {
            this.feedback.error(
              this.translation.t('forYou.refreshError'),
              this.translation.t('nav.forYou'),
            );

            this.saveCurrentState();
          } else {
            this.batchId.set(null);

            this.events.set([]);

            this.explanations.set([]);

            this.clearCachedState();

            this.errorMessage.set('forYou.loadError');
          }

          this.isLoading.set(false);
        },
      });
  }
}
