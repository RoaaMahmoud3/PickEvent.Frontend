import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import { getPlannerSelectionKey } from '../../constants/day-planner.constants';

import { PlannerActivityCardComponent } from '../planner-activity-card/planner-activity-card.component';
import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';

@Component({
  selector: 'app-planner-timeline',
  standalone: true,
  imports: [PlannerActivityCardComponent, PlannerIssuesComponent],
  templateUrl: './planner-timeline.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerTimelineComponent {
  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly display = inject(DayPlannerDisplayService);

  readonly removeActivity = output<number>();

  readonly editActivity = output<number>();

  readonly replaceActivity = output<number>();

  // ========================================
  // TIMELINE ROWS
  // ========================================

  protected readonly rows = computed(() => {
    const lastPlan = this.state.lastPlan();

    const currentPlan = this.state.plan();

    const activities = new Map(
      (lastPlan?.activities ?? []).map((activity) => [
        getPlannerSelectionKey(activity.selection),
        activity,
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

      const previous =
        index > 0 ? activities.get(getPlannerSelectionKey(ordered[index - 1])) : null;

      const gap =
        currentPlan && activity && previous
          ? this.display.durationMinutes(previous.plannedEnd, activity.plannedStart)
          : null;

      return {
        key,

        selection,

        activity,

        gap,

        selected: selected.has(selection.eventId),

        basketStatus: records.get(key) ?? null,

        issues: currentPlan?.issues.filter((issue) => issue.eventId === selection.eventId) ?? [],
      };
    });
  });
}
