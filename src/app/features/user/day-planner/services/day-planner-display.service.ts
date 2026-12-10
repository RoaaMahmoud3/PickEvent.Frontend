import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { TranslationService } from '../../../../core/services/translation.service';
import { LanguageService } from '../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../core/localization/translations';

import { dayPlannerResultsEn } from '../../../../core/localization/day-planner-results.translations';

import { resolveLocalizedText } from '../../../../shared/helpers/localized-text.helper';

import { CalendarDateService } from '../../calendar/services/calendar-date.service';

import type {
  DayPlanStatus,
  PlannerPackageResponse,
  PlannerScheduleType,
} from '../models/day-planner.model';

@Injectable({
  providedIn: 'root',
})
export class DayPlannerDisplayService {
  private readonly translation = inject(TranslationService);

  private readonly language = inject(LanguageService);

  private readonly localeFormat = inject(LocaleFormatService);

  private readonly calendarDate = inject(CalendarDateService);

  // ========================================
  // DATE AND TIME
  // ========================================

  time(value: string | null): string {
    const parsed = this.calendarDate.parse(value);

    return parsed
      ? this.localeFormat.formatTime(parsed.timestamp)
      : this.translation.t('common.notAvailable');
  }

  durationMinutes(start: string | null, end: string | null): number | null {
    const from = this.calendarDate.parse(start);

    const to = this.calendarDate.parse(end);

    if (!from || !to || to.timestamp <= from.timestamp) {
      return null;
    }

    return Math.ceil((to.timestamp - from.timestamp) / 60000);
  }

  // ========================================
  // PACKAGE DISPLAY
  // ========================================

  packageName(value: PlannerPackageResponse | null): string {
    if (!value) {
      return '';
    }

    return resolveLocalizedText(this.language.language(), value.name, value.nameAr, value.nameEn);
  }

  // ========================================
  // API DISPLAY CODES
  // ========================================

  issue(code: string): string {
    if (code.startsWith('DayPlanner.') && Object.hasOwn(dayPlannerResultsEn, code)) {
      return this.translation.t(code as TranslationKey);
    }

    return this.translation.t('planner.workspace.error');
  }

  reason(code: string): string {
    const key = `planner.reason.${code}`;

    return Object.hasOwn(dayPlannerResultsEn, key) ? this.translation.t(key as TranslationKey) : '';
  }

  status(value: DayPlanStatus): string {
    const key = `planner.status.${value}`;

    return Object.hasOwn(dayPlannerResultsEn, key)
      ? this.translation.t(key as TranslationKey)
      : this.translation.t('common.unknown');
  }

  schedule(value: PlannerScheduleType): string {
    const key = `planner.schedule.${value}`;

    return Object.hasOwn(dayPlannerResultsEn, key)
      ? this.translation.t(key as TranslationKey)
      : this.translation.t('common.unknown');
  }

  // ========================================
  // HTTP ERROR MAPPING
  // ========================================

  errorCodes(error: unknown): string[] {
    if (!(error instanceof HttpErrorResponse)) {
      return [];
    }

    const codes = new Set<string>();

    const add = (value: unknown): void => {
      if (
        typeof value === 'string' &&
        value.startsWith('DayPlanner.') &&
        Object.hasOwn(dayPlannerResultsEn, value)
      ) {
        codes.add(value);
      }
    };

    const body = error.error;

    if (body && typeof body === 'object') {
      add(body.title);

      add(body.detail);

      if (Array.isArray(body.errors)) {
        for (const item of body.errors) {
          add(item?.code);

          add(item?.description);
        }
      }
    }

    if (codes.size === 0) {
      if (error.status === 429) {
        codes.add('DayPlanner.Busy');
      } else if (error.status === 503) {
        codes.add('DayPlanner.Timeout');
      }
    }

    return [...codes];
  }
}
