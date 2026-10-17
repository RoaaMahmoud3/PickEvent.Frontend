import { inject, Injectable } from '@angular/core';
import { retry } from 'rxjs';

import { RecommendationsService } from './recommendations.service';

@Injectable({
  providedIn: 'root',
})
export class RecommendationImpressionTrackerService {
  private readonly recommendationsService = inject(RecommendationsService);

  private readonly pendingByBatch = new Map<string, Set<number>>();
  private readonly inFlightByBatch = new Map<string, Set<number>>();
  private readonly recordedByBatch = new Map<string, Set<number>>();
  private readonly flushTimers = new Map<string, ReturnType<typeof setTimeout>>();

  trackVisible(batchId: string | null, eventId: number): void {
    if (!batchId || eventId <= 0 || this.isAlreadyTracked(batchId, eventId)) {
      return;
    }

    const pending = this.getOrCreateSet(this.pendingByBatch, batchId);

    pending.add(eventId);

    this.scheduleFlush(batchId);
  }

  private scheduleFlush(batchId: string): void {
    if (this.flushTimers.has(batchId)) {
      return;
    }

    const timer = setTimeout(() => {
      this.flushTimers.delete(batchId);
      this.flush(batchId);
    }, 250);

    this.flushTimers.set(batchId, timer);
  }

  private flush(batchId: string): void {
    const pending = this.pendingByBatch.get(batchId);

    if (!pending || pending.size === 0) {
      return;
    }

    const eventIds = Array.from(pending);

    pending.clear();
    this.pendingByBatch.delete(batchId);

    const inFlight = this.getOrCreateSet(this.inFlightByBatch, batchId);

    for (const eventId of eventIds) {
      inFlight.add(eventId);
    }

    this.recommendationsService
      .recordImpressions({
        batchId,
        eventIds,
      })
      .pipe(
        retry({
          count: 2,
          delay: 1000,
        }),
      )
      .subscribe({
        next: () => {
          const recorded = this.getOrCreateSet(this.recordedByBatch, batchId);

          for (const eventId of eventIds) {
            recorded.add(eventId);
          }

          this.removeInFlight(batchId, eventIds);
        },

        error: (error) => {
          console.error('Failed to record recommendation impressions', error);

          this.removeInFlight(batchId, eventIds);
        },
      });
  }

  private isAlreadyTracked(batchId: string, eventId: number): boolean {
    return (
      this.recordedByBatch.get(batchId)?.has(eventId) === true ||
      this.pendingByBatch.get(batchId)?.has(eventId) === true ||
      this.inFlightByBatch.get(batchId)?.has(eventId) === true
    );
  }

  private removeInFlight(batchId: string, eventIds: number[]): void {
    const inFlight = this.inFlightByBatch.get(batchId);

    if (!inFlight) {
      return;
    }

    for (const eventId of eventIds) {
      inFlight.delete(eventId);
    }

    if (inFlight.size === 0) {
      this.inFlightByBatch.delete(batchId);
    }
  }

  private getOrCreateSet(
    map: Map<string, Set<number>>,
    batchId: string,
  ): Set<number> {
    let values = map.get(batchId);

    if (!values) {
      values = new Set<number>();
      map.set(batchId, values);
    }

    return values;
  }
}