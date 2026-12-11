import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import type { PlannerIssue } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-issues',
  standalone: true,
  templateUrl: './planner-issues.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerIssuesComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly display = inject(DayPlannerDisplayService);

  private readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS
  // ========================================

  readonly issues = input<PlannerIssue[]>([]);

  // ========================================
  // REMOVE DUPLICATE ISSUES
  // ========================================

  protected readonly uniqueIssues = computed(() => {
    const keys = new Set<string>();

    return this.issues().filter((issue) => {
      const key = JSON.stringify([
        issue.code,
        issue.severity,
        issue.eventId,
        issue.sessionId,
        issue.ticketPackageId,
        issue.limit,
        issue.actual,
      ]);

      if (keys.has(key)) {
        return false;
      }

      keys.add(key);

      return true;
    });
  });

  // ========================================
  // LOCALIZED ISSUE MESSAGE
  // ========================================

  protected message(issue: PlannerIssue): string {
    if (
      issue.code === 'DayPlanner.AgeConfirmationRequired' &&
      typeof issue.limit === 'number' &&
      Number.isInteger(issue.limit) &&
      issue.limit > 0
    ) {
      return this.translation.t('planner.age.required', {
        age: this.localeFormat.formatNumber(issue.limit),
      });
    }

    return this.display.issue(issue.code);
  }
}
