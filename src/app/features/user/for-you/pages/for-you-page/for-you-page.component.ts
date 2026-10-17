import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import {
  LucideCoffee,
  LucideHeart,
  LucideLaugh,
  LucidePalette,
  LucideRefreshCw,
  LucideRocket,
  LucideSparkles,
  LucideUsers,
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

interface MoodOption {
  label: string;
  value: RecommendationMood | null;
}

@Component({
  selector: 'app-for-you-page',
  standalone: true,
  imports: [
    EventCardComponent,
    RecommendationImpressionDirective,
    LucideCoffee,
    LucideHeart,
    LucideLaugh,
    LucidePalette,
    LucideRefreshCw,
    LucideRocket,
    LucideSparkles,
    LucideUsers,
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

  events = signal<EventResponse[]>([]);
  explanations = signal<RecommendationExplanationResponse[]>([]);

  batchId = signal<string | null>(null);
  selectedMood = signal<RecommendationMood | null>(null);
  openedReasonEventId = signal<number | null>(null);

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  pageSize = 12;

  moodOptions: MoodOption[] = [
    { label: 'For You', value: null },
    { label: 'Laugh & Chill', value: 'LaughAndChill' },
    { label: 'Live Energy', value: 'LiveEnergy' },
    { label: 'Creative', value: 'CreativeMood' },
    { label: 'Adventure', value: 'AdventureMode' },
    { label: 'Calm & Cozy', value: 'CalmAndCozy' },
    { label: 'Family Time', value: 'FamilyTime' },
    { label: 'Date Night', value: 'DateNight' },
    { label: 'Surprise Me', value: 'SurpriseMe' },
  ];

  explanationsByEventId = computed(() => {
    return new Map<number, string[]>(
      this.explanations().map((explanation) => [
        explanation.eventId,
        explanation.reasons,
      ]),
    );
  });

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

  refreshRecommendations(): void {
    if (this.isLoading()) {
      return;
    }

    this.requestRecommendations(
      this.selectedMood(),
      this.batchId(),
    );
  }

  getReasons(eventId: number): string[] {
    return this.explanationsByEventId().get(eventId) ?? [];
  }

  toggleRecommendationReason(eventId: number): void {
    this.openedReasonEventId.update((currentId) =>
      currentId === eventId ? null : eventId,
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
              : item,
          ),
        );

        this.updatingFavoriteIds.delete(event.id);

        if (wasFavorite) {
          this.feedback.remove(
            'Event removed from your favorites',
            'Favorites',
          );
        } else {
          this.feedback.success(
            'Event added to your favorites',
            'Favorites',
          );
        }
      },

      error: (error) => {
        console.error('Failed to update favorite', error);

        this.updatingFavoriteIds.delete(event.id);

        this.feedback.error(
          'Could not update your favorites. Please try again.',
          'Favorites',
        );
      },
    });
  }

  private requestRecommendations(
    mood: RecommendationMood | null,
    previousBatchId: string | null,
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
          console.error('Failed to load recommendations', error);

          if (hasExistingFeed) {
            this.feedback.error(
              'Could not update your recommendations. Please try again.',
              'For You',
            );
          } else {
            this.batchId.set(null);
            this.events.set([]);
            this.explanations.set([]);

            this.errorMessage.set(
              'Could not load your recommendations. Please try again.',
            );
          }

          this.isLoading.set(false);
        },
      });
  }
}