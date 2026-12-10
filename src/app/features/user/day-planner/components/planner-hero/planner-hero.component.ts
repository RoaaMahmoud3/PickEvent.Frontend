import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';

import { RouterLink } from '@angular/router';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { DayPlannerStateService } from '../../services/day-planner-state.service';

@Component({
  selector: 'app-planner-hero',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './planner-hero.component.html',
  styleUrl: './planner-hero.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerHeroComponent implements OnInit {
  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly state = inject(DayPlannerStateService);

  // ========================================
  // ILLUSTRATIVE ITINERARY
  // ========================================

  protected readonly preview: readonly {
    label: TranslationKey;
    type: 'morning' | 'afternoon' | 'evening';
  }[] = [
    {
      label: 'planner.hero.morning',
      type: 'morning',
    },
    {
      label: 'planner.hero.afternoon',
      type: 'afternoon',
    },
    {
      label: 'planner.hero.evening',
      type: 'evening',
    },
  ];

  ngOnInit(): void {
    this.state.synchronizeSession();
  }
}
