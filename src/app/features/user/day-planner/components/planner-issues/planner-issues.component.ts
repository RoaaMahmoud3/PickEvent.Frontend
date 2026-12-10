import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import type { PlannerIssue } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-issues',
  standalone: true,
  templateUrl: './planner-issues.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerIssuesComponent {
  protected readonly display = inject(DayPlannerDisplayService);

  readonly issues = input<PlannerIssue[]>([]);

  protected readonly uniqueIssues = computed(() => {
    const keys = new Set<string>();

    return this.issues().filter((issue) => {
      const key = JSON.stringify([
        issue.code,
        issue.severity,
        issue.eventId,
        issue.sessionId,
        issue.ticketPackageId,
      ]);

      if (keys.has(key)) {
        return false;
      }

      keys.add(key);

      return true;
    });
  });
}
