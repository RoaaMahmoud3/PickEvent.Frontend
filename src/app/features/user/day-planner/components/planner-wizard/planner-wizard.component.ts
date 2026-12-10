import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  output,
  signal,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { finalize, Subscription } from 'rxjs';

import { AuthService, SessionChangedError } from '../../../../auth/services/auth.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { CalendarDateService } from '../../../calendar/services/calendar-date.service';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import {
  DAY_PLANNER_LIMITS,
  PLANNER_BREAK_OPTIONS,
  PLANNER_MOODS,
} from '../../constants/day-planner.constants';

import {
  normalizePlannerTime,
  validatePlannerStep,
} from '../../helpers/day-planner-validation.helper';

import type { PlannerMode, PlannerMood, PlannerStep } from '../../models/day-planner.model';

import type { PlannerLookups } from '../../models/day-planner-lookups.model';

import { DayPlannerLookupsService } from '../../services/day-planner-lookups.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';

import { PlannerProgressComponent } from '../planner-progress/planner-progress.component';

@Component({
  selector: 'app-planner-wizard',
  standalone: true,
  imports: [PlannerProgressComponent, SkeletonComponent, ErrorStateComponent],
  templateUrl: './planner-wizard.component.html',
  styleUrl: './planner-wizard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerWizardComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly display = inject(EventDisplayService);

  private readonly lookupsService = inject(DayPlannerLookupsService);

  private readonly calendarDate = inject(CalendarDateService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // OUTPUT
  // ========================================

  readonly startPlanning = output<PlannerMode>();

  // ========================================
  // LOOKUP STATE
  // ========================================

  protected readonly lookups = signal<PlannerLookups | null>(null);

  protected readonly isLoading = signal(true);

  protected readonly hasError = signal(false);

  private lookupSubscription: Subscription | null = null;

  // ========================================
  // FORM VALIDATION STATE
  // ========================================

  private readonly showErrors = signal(false);

  protected readonly errors = computed<TranslationKey[]>(() => {
    const data = this.lookups();

    if (!this.showErrors() || !data) {
      return [];
    }

    return validatePlannerStep(this.state.step(), this.state.settings(), data, this.calendarDate);
  });

  // ========================================
  // FORM OPTIONS
  // ========================================

  protected readonly limits = DAY_PLANNER_LIMITS;

  protected readonly moods = PLANNER_MOODS;

  protected readonly breakOptions = PLANNER_BREAK_OPTIONS;

  protected readonly activityOptions = Array.from(
    { length: DAY_PLANNER_LIMITS.maxActivities },
    (_, index) => index + 1,
  );

  protected readonly cities = computed(() => this.lookups()?.cities ?? []);

  protected readonly areas = computed(
    () =>
      this.lookups()?.areas.filter((area) => area.cityId === this.state.settings().cityId) ?? [],
  );

  protected readonly categories = computed(() => this.lookups()?.categories ?? []);

  protected readonly selectedCity = computed(
    () => this.cities().find((city) => city.id === this.state.settings().cityId) ?? null,
  );

  protected readonly selectedArea = computed(
    () => this.areas().find((area) => area.id === this.state.settings().areaId) ?? null,
  );

  // ========================================
  // SHARED INPUT STYLING
  // ========================================

  protected readonly fieldClass =
    'w-full min-h-12 rounded-2xl border border-[#E4D8CC] ' +
    'bg-[#FFFCF9] px-4 py-3 text-[#17233C] outline-none ' +
    'transition focus:border-[#F07A24] focus:ring-2 ' +
    'focus:ring-orange-200 disabled:opacity-50 ' +
    'dark:border-(--theme-border) ' +
    'dark:bg-(--theme-surface-raised) ' +
    'dark:text-(--theme-text) ' +
    'dark:focus:ring-orange-500/30';

  // ========================================
  // INITIALIZATION
  // ========================================

  ngOnInit(): void {
    this.state.synchronizeSession();

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.lookupSubscription?.unsubscribe();

      this.lookups.set(null);

      this.hasError.set(false);

      this.showErrors.set(false);

      this.state.synchronizeSession();

      const session = this.authService.getSessionContext();

      if (
        session.userId !== null &&
        session.sessionId !== null &&
        this.authService.isCurrentSession(session)
      ) {
        this.loadLookups();
      } else {
        this.isLoading.set(false);
      }
    });

    this.loadLookups();
  }

  // ========================================
  // LOAD FORM OPTIONS
  // ========================================

  protected loadLookups(): void {
    this.lookupSubscription?.unsubscribe();

    this.isLoading.set(true);

    this.hasError.set(false);

    this.lookupSubscription = this.lookupsService
      .load()
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.isLoading.set(false);
        }),
      )
      .subscribe({
        next: (data) => {
          this.lookups.set(data);
        },

        error: (error: unknown) => {
          if (error instanceof SessionChangedError) {
            return;
          }

          this.hasError.set(true);
        },
      });
  }

  // ========================================
  // DATE AND LOCATION
  // ========================================

  protected today(): string {
    return this.calendarDate.todayKey();
  }

  protected updateDate(value: string): void {
    this.state.updateSettings({
      date: value,
    });
  }

  protected updateCity(value: string): void {
    const cityId = Number(value);

    this.state.updateSettings({
      cityId,
    });
  }

  protected updateArea(value: string): void {
    this.state.updateSettings({
      areaId: value ? Number(value) : null,
    });
  }

  protected updateTime(field: 'startTime' | 'endTime', value: string): void {
    this.state.updateSettings({
      [field]: normalizePlannerTime(value),
    });
  }

  protected timeInputValue(value: string | null): string {
    return value?.slice(0, 5) ?? '';
  }

  // ========================================
  // GROUP AND BUDGET
  // ========================================

  protected updatePeople(input: HTMLInputElement): void {
    const people = input.valueAsNumber;

    this.state.updateSettings({
      people: Number.isFinite(people) ? people : 0,
    });
  }

  protected updateBudget(input: HTMLInputElement): void {
    const value = input.valueAsNumber;

    // A truly empty field means unlimited budget.
    // An invalid number must not become unlimited.

    const budget =
      input.value === '' && !input.validity.badInput ? null : Number.isFinite(value) ? value : -1;

    this.state.updateSettings({
      totalBudget: budget,
    });
  }

  protected updateBreak(value: string): void {
    this.state.updateSettings({
      breakMinutes: Number(value),
    });
  }

  protected updateMaxActivities(value: string): void {
    this.state.updateSettings({
      maxActivities: Number(value),
    });
  }

  // ========================================
  // MOOD SELECTION
  // ========================================

  protected selectMood(mood: PlannerMood | null): void {
    this.state.updateSettings({
      mood: this.state.settings().mood === mood ? null : mood,
    });
  }

  protected moodLabel(code: string): string {
    return this.translation.t(`planner.mood.${code}` as TranslationKey);
  }

  // ========================================
  // CATEGORY SELECTION
  // ========================================

  protected isCategorySelected(categoryId: number): boolean {
    return this.state.settings().preferredCategoryIds.includes(categoryId);
  }

  protected toggleCategory(categoryId: number): void {
    const selected = this.state.settings().preferredCategoryIds;

    if (selected.includes(categoryId)) {
      this.state.updateSettings({
        preferredCategoryIds: selected.filter((id) => id !== categoryId),
      });

      return;
    }

    if (selected.length >= DAY_PLANNER_LIMITS.maxPreferredCategories) {
      return;
    }

    this.state.updateSettings({
      preferredCategoryIds: [...selected, categoryId],
    });
  }

  // ========================================
  // MODE SELECTION
  // ========================================

  protected selectMode(mode: PlannerMode): void {
    this.state.setMode(mode);
  }

  // ========================================
  // PREVIOUS STEP
  // ========================================

  protected previous(): void {
    const step = this.state.step();

    if (step <= 1 || this.state.busy()) {
      return;
    }

    this.showErrors.set(false);

    this.state.setStep((step - 1) as PlannerStep);
  }

  // ========================================
  // NEXT STEP
  // ========================================

  protected next(): void {
    const lookups = this.lookups();

    if (!lookups || this.state.busy()) {
      return;
    }

    const step = this.state.step();

    const errors = validatePlannerStep(step, this.state.settings(), lookups, this.calendarDate);

    if (errors.length > 0) {
      this.showErrors.set(true);

      return;
    }

    this.showErrors.set(false);

    if (step < 4) {
      this.state.setStep((step + 1) as PlannerStep);

      return;
    }

    // Revalidate all preceding steps.
    // Settings or time may have changed
    // while the user was completing the form.

    for (const current of [1, 2, 3] as const) {
      const stepErrors = validatePlannerStep(
        current,
        this.state.settings(),
        lookups,
        this.calendarDate,
      );

      if (stepErrors.length > 0) {
        this.state.setStep(current);

        this.showErrors.set(true);

        return;
      }
    }

    // The parent page handles generation
    // or manual planning initialization.

    this.startPlanning.emit(this.state.mode());
  }
}
