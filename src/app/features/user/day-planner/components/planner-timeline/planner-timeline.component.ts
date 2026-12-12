import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import { getPlannerSelectionKey } from '../../constants/day-planner.constants';

import { PlannerActivityCardComponent } from '../planner-activity-card/planner-activity-card.component';
import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';

import {
  PlannerTransitionComponent,
  transitionOwnsIssue,
} from '../planner-transition/planner-transition.component';

import type { PlannerSelection, PlannerTransitionResponse } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-timeline',
  standalone: true,
  imports: [PlannerActivityCardComponent, PlannerIssuesComponent, PlannerTransitionComponent],
  templateUrl: './planner-timeline.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerTimelineComponent {
  protected readonly state = inject(DayPlannerStateService);
  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);
  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  readonly removeActivity = output<number>();
  readonly editActivity = output<number>();
  readonly replaceActivity = output<number>();

  protected readonly currentPlan = computed(() =>
    this.state.rejectedGeneration() !== null ? null : this.state.plan(),
  );

  protected readonly isDisplayStale = computed(
    () => this.state.isPlanStale() || this.state.rejectedGeneration() !== null,
  );

  protected readonly rows = computed(() => {
    const plan = this.currentPlan();
    const displayPlan = plan ?? this.state.lastPlan();

    const activities = new Map(
      (displayPlan?.activities ?? []).map((activity) => [
        getPlannerSelectionKey(activity.selection),
        activity,
      ]),
    );

    const transitions = new Map(
      (plan?.transitions ?? []).map((transition) => [this.transitionKey(transition), transition]),
    );

    const records = new Map(
      this.state.basketRecords().map((record) => [record.key, record.status]),
    );

    const selected = new Set(this.state.selectedEventIds());
    const changedAgeIds = new Set(this.state.ageRequirementChangedEventIds());

    const ordered = [...this.state.draft()].sort(
      (first, second) =>
        (first.plannedStart ?? '99:99:99').localeCompare(second.plannedStart ?? '99:99:99') ||
        first.eventId - second.eventId,
    );

    const rows = ordered.map((selection, index) => {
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
        ageRequirementChanged: changedAgeIds.has(selection.eventId),
        basketStatus: records.get(key) ?? null,
      };
    });

    // Deduplicate only against transitions actually displayed.
    const displayedTransitions = rows
      .map((row) => row.transition)
      .filter((transition): transition is PlannerTransitionResponse => transition !== null);

    const planIssues = plan?.issues ?? [];

    return rows.map((row) => ({
      ...row,

      issues: planIssues.filter(
        (issue) =>
          issue.scope === 'Plan' &&
          issue.eventId === row.selection.eventId &&
          !displayedTransitions.some((transition) => transitionOwnsIssue(issue, transition)),
      ),
    }));
  });

  protected plannedTime(value: string | null): string {
    if (!value) {
      return this.translation.t('common.notAvailable');
    }

    return this.plannerDisplay.time(`${this.state.settings().date}T${value}`);
  }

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
