import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';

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

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';
import { FavoritesService } from '../../../favorites/services/favorites.service';

import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

import {
  RecommendationExplanationResponse,
  RecommendationMood,
} from '../../../recommendations/models/recommendation.model';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';

// ========================================
// PAGE MODELS
// ========================================

interface MoodOption {
  label: string;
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
  savedAt: number;
}

// ========================================
// SESSION CACHE
// ========================================

// In-memory cache only; no authentication tokens stored.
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

  // ========================================
  // SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();
  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private readonly updatingFavoriteIds = new Set<number>();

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
  readonly errorMessage = signal<string | null>(null);

  readonly pageSize = 12;

  // ========================================
  // MOOD OPTIONS
  // ========================================

  readonly moodOptions: MoodOption[] = [
    { label: 'For You', value: null, tone: 'orange' },
    { label: 'Laugh & Chill', value: 'LaughAndChill', tone: 'yellow' },
    { label: 'Live Energy', value: 'LiveEnergy', tone: 'red' },
    { label: 'Creative', value: 'CreativeMood', tone: 'purple' },
    { label: 'Adventure', value: 'AdventureMode', tone: 'green' },
    { label: 'Calm & Cozy', value: 'CalmAndCozy', tone: 'sage' },
    { label: 'Family Time', value: 'FamilyTime', tone: 'blue' },
    { label: 'Date Night', value: 'DateNight', tone: 'rose' },
    { label: 'Surprise Me', value: 'SurpriseMe', tone: 'peach' },
  ];

  readonly selectedMoodOption = computed(
    () =>
      this.moodOptions.find((option) => option.value === this.selectedMood()) ??
      this.moodOptions[0],
  );

  readonly explanationsByEventId = computed(
    () =>
      new Map<number, string[]>(
        this.explanations().map((explanation) => [explanation.eventId, explanation.reasons]),
      ),
  );

  // ========================================
  // LIFECYCLE
  // ========================================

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

    this.events.set([...cached.events]);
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

    cachedForYouState = {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,
      events: [...this.events()],
      explanations: [...this.explanations()],
      batchId: currentBatchId,
      selectedMood: this.selectedMood(),
      openedReasonEventId: this.openedReasonEventId(),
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
        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id ? { ...item, isFavorite: !wasFavorite } : item,
          ),
        );

        this.updatingFavoriteIds.delete(event.id);
        this.saveCurrentState();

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

          this.selectedMood.set(mood);
          this.batchId.set(response.batchId);
          this.events.set(response.events);
          this.explanations.set(response.explanations);

          this.isLoading.set(false);

          if (response.events.length === 0) {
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
            // Keep the current feed after a failed refresh.
            this.feedback.error(
              'Could not update your recommendations. Please try again.',
              'For You',
            );

            this.saveCurrentState();
          } else {
            this.batchId.set(null);
            this.events.set([]);
            this.explanations.set([]);

            this.clearCachedState();

            this.errorMessage.set('Could not load your recommendations. Please try again.');
          }

          this.isLoading.set(false);
        },
      });
  }
}
