import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnChanges,
  output,
  signal,
  type SimpleChanges,
} from '@angular/core';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';
import { EventDisplayService } from '../../../events/services/event-display.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';
import { hasDemoDuration } from '../../helpers/day-planner-demo.helper';
import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';
import type {
  PlannerManualProposalInput,
  PlannerOptionResponse,
  PlannerSelection,
} from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-activity-editor',
  standalone: true,
  imports: [PlannerIssuesComponent],
  templateUrl: './planner-activity-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerActivityEditorComponent implements OnChanges {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);
  protected readonly display = inject(EventDisplayService);
  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  // ========================================
  // INPUTS AND OUTPUTS
  // ========================================

  readonly option = input.required<PlannerOptionResponse>();
  readonly proposal = input<PlannerOptionResponse | null>(null);
  readonly request = input.required<PlannerManualProposalInput>();
  readonly planDate = input.required<string>();
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly errors = input<readonly string[]>([]);

  readonly requestProposal = output<PlannerManualProposalInput>();
  readonly save = output<PlannerSelection>();
  readonly cancel = output<void>();
  readonly selectionChanged = output<void>();

  // ========================================
  // EDITOR STATE
  // ========================================

  protected readonly preferredStart = signal('');
  protected readonly visitDuration = signal('');
  protected readonly visitorConfirmed = signal(false);
  protected readonly chosenStart = signal<string | null>(null);

  protected readonly current = computed(() => this.proposal() ?? this.option());
  protected readonly demoDuration = computed(() => hasDemoDuration(this.current()));

  protected readonly isFlexible = computed(() => this.option().scheduleType === 'Flexible');

  protected readonly canCustomizeDuration = computed(
    () =>
      this.isFlexible() &&
      (this.option().isEstimatedDuration || this.proposal()?.isEstimatedDuration === true),
  );

  protected readonly needsVisitorCategory = computed(
    () =>
      !this.current().issues.some(
        (issue) => issue.code === 'DayPlanner.InvalidMetadata' && issue.severity === 'Error',
      ) &&
      (this.option().requiredInputs.includes('DayPlanner.VisitorCategoryRequired') ||
        this.current().requiredInputs.includes('DayPlanner.VisitorCategoryRequired')),
  );

  protected readonly minimumAge = computed(() => {
    const age = this.option().event.minimumAge;
    return typeof age === 'number' && Number.isFinite(age) && age > 0 ? age : null;
  });

  protected readonly placements = computed(() => {
    const proposal = this.proposal();
    return proposal?.proposalVerified === true ? proposal.placements : [];
  });

  protected readonly selection = computed(
    () => this.placements().find((item) => item.plannedStart === this.chosenStart()) ?? null,
  );

  protected readonly total = computed(() => {
    const selection = this.selection();
    const price = this.current().unitPrice;
    return selection && price !== null ? selection.quantity * price : null;
  });

  protected readonly visibleIssues = computed(() =>
    this.current().issues.filter(
      (issue) =>
        issue.scope === 'Plan' &&
        issue.code !== 'DayPlanner.AgeConfirmationRequired' &&
        issue.code !== 'DayPlanner.TravelNotChecked' &&
        issue.code !== 'DayPlanner.VisitorCategoryRequired',
    ),
  );

  protected readonly preferredUnavailable = computed(() => {
    const preferred = this.request().preferredStart;
    return (
      preferred !== null &&
      this.placements().length > 0 &&
      !this.placements().some((item) => item.plannedStart === preferred)
    );
  });

  protected readonly validInputs = computed(() => {
    const value = this.visitDuration();
    const minutes = Number(value);
    return (
      !this.canCustomizeDuration() ||
      value === '' ||
      (Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440)
    );
  });

  protected readonly dirty = computed(() => {
    const previous = this.request();
    return (
      this.normalizeTime(this.preferredStart()) !== previous.preferredStart ||
      this.durationInput() !== previous.visitDurationMinutes ||
      this.visitorConfirmed() !== previous.confirmVisitorCategory
    );
  });

  protected readonly canApply = computed(
    () =>
      !this.disabled() &&
      !this.loading() &&
      !this.dirty() &&
      this.validInputs() &&
      this.proposal()?.proposalVerified === true &&
      this.selection() !== null,
  );

  // ========================================
  // INITIALIZATION
  // ========================================

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['request']) {
      const request = this.request();
      this.preferredStart.set(request.preferredStart ?? '');
      this.visitDuration.set(request.visitDurationMinutes?.toString() ?? '');
      this.visitorConfirmed.set(request.confirmVisitorCategory);
    }

    if (changes['proposal']) {
      this.chosenStart.set(this.proposal()?.suggestedSelection?.plannedStart ?? null);
    }
  }

  // ========================================
  // USER PREFERENCES
  // ========================================

  protected updatePreferred(value: string): void {
    if (this.disabled() || this.loading()) return;
    this.preferredStart.set(value);
    this.selectionChanged.emit();
  }

  protected updateDuration(value: string): void {
    if (this.disabled() || this.loading()) return;
    this.visitDuration.set(value);
    this.selectionChanged.emit();
  }

  protected updateVisitor(value: boolean): void {
    if (this.disabled() || this.loading()) return;
    this.visitorConfirmed.set(value);
    this.selectionChanged.emit();
  }

  protected refresh(): void {
    if (this.disabled() || this.loading() || !this.validInputs()) return;

    this.requestProposal.emit({
      ...this.request(),
      preferredStart: this.isFlexible() ? this.normalizeTime(this.preferredStart()) : null,
      visitDurationMinutes: this.canCustomizeDuration() ? this.durationInput() : null,
      confirmVisitorCategory: this.needsVisitorCategory() && this.visitorConfirmed(),
    });
  }

  protected choose(selection: PlannerSelection): void {
    if (this.disabled() || this.loading() || this.dirty() || !this.placements().includes(selection))
      return;
    this.chosenStart.set(selection.plannedStart);
    this.selectionChanged.emit();
  }

  protected submit(): void {
    const selection = this.selection();
    if (this.canApply() && selection) this.save.emit(structuredClone(selection));
  }

  // ========================================
  // PRESENTATION HELPERS
  // ========================================

  protected time(value: string | null): string {
    return value
      ? this.plannerDisplay.time(this.planDate() + 'T' + value)
      : this.translation.t('common.notAvailable');
  }

  private durationInput(): number | null {
    const value = this.visitDuration();
    return !this.canCustomizeDuration() || value === '' ? null : Number(value);
  }

  private normalizeTime(value: string): string | null {
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value + ':00';
    return /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value) ? value : null;
  }
}
