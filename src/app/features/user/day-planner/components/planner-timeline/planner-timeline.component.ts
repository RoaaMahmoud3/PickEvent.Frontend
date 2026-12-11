import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';

import { getPlannerSelectionKey } from '../../constants/day-planner.constants';

import { PlannerActivityCardComponent } from '../planner-activity-card/planner-activity-card.component';
import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';
import { PlannerTransitionComponent } from '../planner-transition/planner-transition.component';

import type { PlannerSelection, PlannerTransitionResponse } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-timeline',
  standalone: true,
  imports: [PlannerActivityCardComponent, PlannerIssuesComponent, PlannerTransitionComponent],
  templateUrl: './planner-timeline.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerTimelineComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  private readonly eventDisplay = inject(EventDisplayService);

  // ========================================
  // OUTPUTS
  // ========================================

  readonly removeActivity = output<number>();

  readonly editActivity = output<number>();

  readonly replaceActivity = output<number>();

  // ========================================
  // CURRENT TRAVEL RESPONSE
  // ========================================

  protected readonly currentPlan = computed(() => {
    // A failed regeneration preserves the draft,
    // but its previous travel estimates must not
    // be presented as newly verified results.

    if (this.state.rejectedGeneration() !== null) {
      return null;
    }

    return this.state.plan();
  });

  protected readonly isDisplayStale = computed(
    () => this.state.isPlanStale() || this.state.rejectedGeneration() !== null,
  );

  // ========================================
  // TIMELINE ROWS
  // ========================================

  protected readonly rows = computed(() => {
    const lastPlan = this.state.lastPlan();

    const currentPlan = this.currentPlan();

    const activities = new Map(
      (lastPlan?.activities ?? []).map((activity) => [
        getPlannerSelectionKey(activity.selection),
        activity,
      ]),
    );

    const transitions = new Map(
      (currentPlan?.transitions ?? []).map((transition) => [
        this.transitionKey(transition),
        transition,
      ]),
    );

    const records = new Map(
      this.state.basketRecords().map((record) => [record.key, record.status]),
    );

    const selected = new Set(this.state.selectedEventIds());

    const ordered = [...this.state.draft()].sort(
      (first, second) =>
        (first.plannedStart ?? '99:99:99').localeCompare(second.plannedStart ?? '99:99:99') ||
        first.eventId - second.eventId,
    );

    return ordered.map((selection, index) => {
      const key = getPlannerSelectionKey(selection);

      const activity = activities.get(key) ?? null;

      const previous = index > 0 ? ordered[index - 1] : null;

      const transition = previous
        ? (transitions.get(this.selectionPairKey(previous, selection)) ?? null)
        : null;

      return {
        key,

        selection,

        activity,

        hasPrevious: previous !== null,

        transition,

        selected: selected.has(selection.eventId),

        basketStatus: records.get(key) ?? null,

        issues: currentPlan?.issues.filter((issue) => issue.eventId === selection.eventId) ?? [],
      };
    });
  });

  // ========================================
  // SELECTED PURCHASE TIMELINE
  // ========================================

  protected readonly hasSelectedSubset = computed(() => {
    const selected = this.state.selectedEventIds();

    return selected.length >= 2 && selected.length < this.state.draft().length;
  });

  protected readonly selectedPlan = computed(() => {
    const plan = this.currentPlan();

    if (!plan || !plan.validatedAtUtc || !this.hasSelectedSubset()) {
      return null;
    }

    const selected = new Set(this.state.selectedEventIds());

    const responseIds = new Set(plan.selectedEventIds);

    // A selected-transition response is only
    // applicable to the exact purchase selection
    // that was validated.

    if (
      selected.size !== responseIds.size ||
      responseIds.size !== plan.selectedEventIds.length ||
      ![...selected].every((id) => responseIds.has(id))
    ) {
      return null;
    }

    return plan;
  });

  // ========================================
  // ROUTE DISPLAY
  // ========================================

  protected selectedRouteLabel(transition: PlannerTransitionResponse): string {
    return this.translation.t('planner.travel.routeLabel', {
      from: this.activityName(transition.fromEventId),

      to: this.activityName(transition.toEventId),
    });
  }

  private activityName(eventId: number): string {
    const activity = this.currentPlan()?.activities.find(
      (item) => item.selection.eventId === eventId,
    );

    if (activity) {
      return this.eventDisplay.title(activity.event);
    }

    return this.translation.t('planner.timeline.eventId', {
      id: this.localeFormat.formatNumber(eventId),
    });
  }

  // ========================================
  // DIRECTIONAL TRANSITION IDENTITY
  // ========================================

  protected transitionKey(transition: PlannerTransitionResponse): string {
    return this.pairKey(
      transition.fromEventId,
      transition.fromSessionId,
      transition.toEventId,
      transition.toSessionId,
    );
  }

  private selectionPairKey(from: PlannerSelection, to: PlannerSelection): string {
    return this.pairKey(from.eventId, from.sessionId, to.eventId, to.sessionId);
  }

  private pairKey(
    fromEventId: number,
    fromSessionId: number | null,
    toEventId: number,
    toSessionId: number | null,
  ): string {
    return [
      `${fromEventId}:${fromSessionId ?? 'event'}`,
      `${toEventId}:${toSessionId ?? 'event'}`,
    ].join('>');
  }
}
