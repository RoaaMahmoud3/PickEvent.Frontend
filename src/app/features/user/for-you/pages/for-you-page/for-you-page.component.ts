
import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';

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

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';
import { FavoritesService } from '../../../favorites/services/favorites.service';

import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

import {
  RecommendationExplanationResponse,
  RecommendationMood,
} from '../../../recommendations/models/recommendation.model';

import { RecommendationsService } from '../../../recommendations/services/recommendations.service';

import {
  getImageUrl,
  handleImageError,
} from '../../../../../shared/helpers/image-url.helper';

interface MoodOption {
  label: string;
  value: RecommendationMood | null;
  tone: string;
}

@Component({
  selector: 'app-for-you-page',
  standalone: true,
  imports: [
    RouterLink,
    EventCardComponent,
    RecommendationImpressionDirective,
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
export class ForYouPageComponent implements OnInit {
  private readonly recommendationsService = inject(RecommendationsService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);

  private readonly updatingFavoriteIds = new Set<number>();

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

  readonly selectedMoodOption = computed(() =>
    this.moodOptions.find(
      (option) => option.value === this.selectedMood()
    ) ?? this.moodOptions[0]
  );

  readonly explanationsByEventId = computed(() =>
    new Map<number, string[]>(
      this.explanations().map((explanation) => [
        explanation.eventId,
        explanation.reasons,
      ])
    )
  );

  ngOnInit(): void {
    this.loadRecommendations();
  }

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

    this.requestRecommendations(
      this.selectedMood(),
      this.batchId()
    );
  }

  getReasons(eventId: number): string[] {
    return this.explanationsByEventId().get(eventId) ?? [];
  }

  toggleRecommendationReason(eventId: number): void {
    this.openedReasonEventId.update((currentId) =>
      currentId === eventId ? null : eventId
    );
  }

  isRecommendationReasonOpen(eventId: number): boolean {
    return this.openedReasonEventId() === eventId;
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
        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id
              ? { ...item, isFavorite: !wasFavorite }
              : item
          )
        );

        this.updatingFavoriteIds.delete(event.id);

        if (wasFavorite) {
          this.feedback.remove(
            'Event removed from your favorites',
            'Favorites'
          );
        } else {
          this.feedback.success(
            'Event added to your favorites',
            'Favorites'
          );
        }
      },

      error: (error) => {
        console.error('Failed to update favorite', error);

        this.updatingFavoriteIds.delete(event.id);

        this.feedback.error(
          'Could not update your favorites. Please try again.',
          'Favorites'
        );
      },
    });
  }

  private requestRecommendations(
    mood: RecommendationMood | null,
    previousBatchId: string | null
  ): void {
    if (this.isLoading()) {
      return;
    }

    const hasExistingFeed =
      this.batchId() !== null &&
      this.events().length > 0;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.openedReasonEventId.set(null);

    this.recommendationsService
      .generateRecommendations({
        pageSize: this.pageSize,
        mood,
        previousBatchId,
      })
      .subscribe({
        next: (response) => {
          this.selectedMood.set(mood);
          this.batchId.set(response.batchId);
          this.events.set(response.events);
          this.explanations.set(response.explanations);
          this.isLoading.set(false);
        },

        error: (error) => {
          console.error(
            'Failed to load recommendations',
            error
          );

          if (hasExistingFeed) {
            this.feedback.error(
              'Could not update your recommendations. Please try again.',
              'For You'
            );
          } else {
            this.batchId.set(null);
            this.events.set([]);
            this.explanations.set([]);

            this.errorMessage.set(
              'Could not load your recommendations. Please try again.'
            );
          }

          this.isLoading.set(false);
        },
      });
  }
}
