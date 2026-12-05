import { inject, Injectable } from '@angular/core';

import { defer, EMPTY, finalize, retry } from 'rxjs';

import { AuthService } from '../../../auth/services/auth.service';

import { RecommendationsService } from './recommendations.service';

interface TrackingSession {
  userId: number | null;
  version: number;
}

@Injectable({
  providedIn: 'root',
})
export class RecommendationImpressionTrackerService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly recommendationsService = inject(RecommendationsService);

  private readonly authService = inject(AuthService);

  // ========================================
  // TRACKING STATE
  // ========================================

  private readonly pendingByBatch = new Map<string, Set<number>>();

  private readonly inFlightByBatch = new Map<string, Set<number>>();

  private readonly recordedByBatch = new Map<string, Set<number>>();

  private readonly flushTimers = new Map<string, ReturnType<typeof setTimeout>>();

  private trackingSession: TrackingSession | null = null;

  // ========================================
  // SESSION MANAGEMENT
  // ========================================

  private captureSession(): TrackingSession {
    return {
      userId: this.authService.getUserId(),

      version: this.authService.getSessionVersion(),
    };
  }

  private isSameSession(session: TrackingSession): boolean {
    return (
      session.userId !== null &&
      this.authService.getUserId() === session.userId &&
      this.authService.getSessionVersion() === session.version
    );
  }

  private synchronizeSession(): TrackingSession {
    const session = this.captureSession();

    if (
      this.trackingSession?.userId !== session.userId ||
      this.trackingSession?.version !== session.version
    ) {
      this.resetTrackingState();

      this.trackingSession = session;
    }

    return session;
  }

  private resetTrackingState(): void {
    for (const timer of this.flushTimers.values()) {
      clearTimeout(timer);
    }

    this.flushTimers.clear();

    this.pendingByBatch.clear();

    this.inFlightByBatch.clear();

    this.recordedByBatch.clear();
  }

  // ========================================
  // TRACK VISIBLE EVENT
  // ========================================

  trackVisible(batchId: string | null, eventId: number): void {
    const session = this.synchronizeSession();

    if (
      session.userId === null ||
      !batchId ||
      !Number.isSafeInteger(eventId) ||
      eventId <= 0 ||
      this.isAlreadyTracked(batchId, eventId)
    ) {
      return;
    }

    const pending = this.getOrCreateSet(this.pendingByBatch, batchId);

    pending.add(eventId);

    this.scheduleFlush(batchId, session);
  }

  // ========================================
  // BATCH SCHEDULING
  // ========================================

  private scheduleFlush(batchId: string, session: TrackingSession): void {
    if (this.flushTimers.has(batchId)) {
      return;
    }

    const timer = setTimeout(() => {
      // Ignore timers belonging to a previous tracking state.

      if (this.flushTimers.get(batchId) !== timer) {
        return;
      }

      this.flushTimers.delete(batchId);

      if (!this.isSameSession(session)) {
        this.synchronizeSession();

        return;
      }

      this.flush(batchId, session);
    }, 250);

    this.flushTimers.set(batchId, timer);
  }

  // ========================================
  // FLUSH IMPRESSIONS
  // ========================================

  private flush(batchId: string, session: TrackingSession): void {
    if (!this.isSameSession(session)) {
      return;
    }

    const pending = this.pendingByBatch.get(batchId);

    if (!pending || pending.size === 0) {
      return;
    }

    const eventIds = Array.from(pending);

    this.pendingByBatch.delete(batchId);

    const inFlight = this.getOrCreateSet(this.inFlightByBatch, batchId);

    for (const eventId of eventIds) {
      inFlight.add(eventId);
    }

    // Validate the original session before the initial
    // request and before every retry subscription.

    defer(() => {
      if (!this.isSameSession(session)) {
        return EMPTY;
      }

      return this.recommendationsService.recordImpressions({
        batchId,
        eventIds,
      });
    })
      .pipe(
        retry({
          count: 2,

          delay: 1000,
        }),

        finalize(() => {
          if (!this.isSameSession(session)) {
            return;
          }

          this.removeInFlight(batchId, eventIds);
        }),
      )
      .subscribe({
        next: () => {
          if (!this.isSameSession(session)) {
            return;
          }

          const recorded = this.getOrCreateSet(this.recordedByBatch, batchId);

          for (const eventId of eventIds) {
            recorded.add(eventId);
          }
        },

        error: (error) => {
          if (!this.isSameSession(session)) {
            return;
          }

          console.error('Failed to record recommendation impressions', error);
        },
      });
  }

  // ========================================
  // DEDUPLICATION
  // ========================================

  private isAlreadyTracked(batchId: string, eventId: number): boolean {
    return (
      this.recordedByBatch.get(batchId)?.has(eventId) === true ||
      this.pendingByBatch.get(batchId)?.has(eventId) === true ||
      this.inFlightByBatch.get(batchId)?.has(eventId) === true
    );
  }

  // ========================================
  // IN-FLIGHT CLEANUP
  // ========================================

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

  // ========================================
  // BATCH SET HELPER
  // ========================================

  private getOrCreateSet(map: Map<string, Set<number>>, batchId: string): Set<number> {
    let values = map.get(batchId);

    if (!values) {
      values = new Set<number>();

      map.set(batchId, values);
    }

    return values;
  }
}
