import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import type { PlannerStep } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-progress',
  standalone: true,
  templateUrl: './planner-progress.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerProgressComponent {
  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  readonly step = input.required<PlannerStep>();

  protected readonly steps: readonly {
    number: PlannerStep;
    label: TranslationKey;
  }[] = [
    {
      number: 1,
      label: 'planner.step.whenWhere',
    },
    {
      number: 2,
      label: 'planner.step.groupBudget',
    },
    {
      number: 3,
      label: 'planner.step.preferences',
    },
    {
      number: 4,
      label: 'planner.step.mode',
    },
  ];
}
