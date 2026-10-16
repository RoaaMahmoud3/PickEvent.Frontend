import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  QueryList,
  signal,
  ViewChildren,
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

import { EventCardComponent } from '../../../events/components/event-card/event-card.component';
import { EventResponse } from '../../../events/models/event.model';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import {
  RecommendationExplanationResponse,
  RecommendationMood,
} from '../../models/recommendation.model';
import { RecommendationsService } from '../../services/recommendations.service';

interface MoodOption {
  label: string;
  value: RecommendationMood | null;
}

@Component({
  selector: 'app-for-you-page',
  standalone: true,
  imports: [
    EventCardComponent,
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
export class ForYouPageComponent implements OnInit, OnDestroy {
  private readonly recommendationsService = inject(RecommendationsService);
  private readonly favoritesService = inject(FavoritesService);

  @ViewChildren('recommendationCard', { read: ElementRef })
  recommendationCards!: QueryList<ElementRef<HTMLElement>>;

  private impressionObserver?: IntersectionObserver;
  private impressionTimer?: ReturnType<typeof setTimeout>;
  private impressionRetryTimer?: ReturnType<typeof setTimeout>;

  private readonly recordedImpressionIds = new Set<number>();
  private readonly pendingImpressionIds = new Set<number>();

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

  ngOnDestroy(): void {
    this.disconnectImpressionObserver();
    this.clearImpressionTimers();
  }

  loadRecommendations(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.openedReasonEventId.set(null);

    this.disconnectImpressionObserver();
    this.resetImpressionTracking();

    this.recommendationsService
      .generateRecommendations({
        pageSize: this.pageSize,
        mood: this.selectedMood(),
      })
      .subscribe({
        next: (response) => {
          this.batchId.set(response.batchId);
          this.events.set(response.events);
          this.explanations.set(response.explanations);

          this.isLoading.set(false);

          setTimeout(() => {
            this.setupImpressionObserver();
          });
        },

        error: (error) => {
          console.error('Failed to load recommendations', error);

          this.batchId.set(null);
          this.events.set([]);
          this.explanations.set([]);

          this.errorMessage.set(
            'Could not load your recommendations. Please try again.',
          );

          this.isLoading.set(false);
        },
      });
  }

  selectMood(mood: RecommendationMood | null): void {
    if (this.selectedMood() === mood || this.isLoading()) {
      return;
    }

    this.selectedMood.set(mood);
    this.loadRecommendations();
  }

  refreshRecommendations(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadRecommendations();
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
    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    request.subscribe({
      next: () => {
        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id
              ? { ...item, isFavorite: !item.isFavorite }
              : item,
          ),
        );
      },

      error: (error) => {
        console.error('Failed to update favorite', error);
      },
    });
  }

  private setupImpressionObserver(): void {
    const batchId = this.batchId();

    if (
      !batchId ||
      typeof IntersectionObserver === 'undefined' ||
      !this.recommendationCards ||
      this.recommendationCards.length === 0
    ) {
      return;
    }

    this.disconnectImpressionObserver();

    this.impressionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.5) {
            continue;
          }

          const element = entry.target as HTMLElement;
          const eventId = Number(element.dataset['eventId']);

          if (
            !eventId ||
            this.recordedImpressionIds.has(eventId) ||
            this.pendingImpressionIds.has(eventId)
          ) {
            continue;
          }

          this.pendingImpressionIds.add(eventId);
          this.impressionObserver?.unobserve(element);
        }

        this.scheduleImpressionFlush();
      },
      {
        threshold: 0.5,
      },
    );

    this.recommendationCards.forEach((card) => {
      const eventId = Number(card.nativeElement.dataset['eventId']);

      if (!eventId || this.recordedImpressionIds.has(eventId)) {
        return;
      }

      this.impressionObserver?.observe(card.nativeElement);
    });
  }

  private scheduleImpressionFlush(): void {
    if (this.pendingImpressionIds.size === 0) {
      return;
    }

    if (this.impressionTimer) {
      clearTimeout(this.impressionTimer);
    }

    this.impressionTimer = setTimeout(() => {
      this.flushImpressions();
    }, 250);
  }

  private flushImpressions(): void {
    const batchId = this.batchId();
    const eventIds = Array.from(this.pendingImpressionIds);

    if (!batchId || eventIds.length === 0) {
      return;
    }

    this.pendingImpressionIds.clear();

    this.recordImpressions(batchId, eventIds, 0);
  }

  private recordImpressions(
    batchId: string,
    eventIds: number[],
    attempt: number,
  ): void {
    if (this.batchId() !== batchId) {
      return;
    }

    this.recommendationsService
      .recordImpressions({
        batchId,
        eventIds,
      })
      .subscribe({
        next: () => {
          if (this.batchId() !== batchId) {
            return;
          }

          for (const eventId of eventIds) {
            this.recordedImpressionIds.add(eventId);
          }
        },

        error: (error) => {
          console.error('Failed to record recommendation impressions', error);

          if (this.batchId() !== batchId) {
            return;
          }

          if (attempt < 1) {
            this.impressionRetryTimer = setTimeout(() => {
              this.recordImpressions(batchId, eventIds, attempt + 1);
            }, 1000);

            return;
          }

          this.setupImpressionObserver();
        },
      });
  }

  private resetImpressionTracking(): void {
    this.recordedImpressionIds.clear();
    this.pendingImpressionIds.clear();

    this.clearImpressionTimers();
  }

  private clearImpressionTimers(): void {
    if (this.impressionTimer) {
      clearTimeout(this.impressionTimer);
      this.impressionTimer = undefined;
    }

    if (this.impressionRetryTimer) {
      clearTimeout(this.impressionRetryTimer);
      this.impressionRetryTimer = undefined;
    }
  }

  private disconnectImpressionObserver(): void {
    this.impressionObserver?.disconnect();
    this.impressionObserver = undefined;
  }
}