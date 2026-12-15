import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { EMPTY, expand, finalize, Observable, reduce, takeUntil } from 'rxjs';

import { environment } from '../../../../../../environments/environment';
import { AuthService, SessionChangedError } from '../../../../auth/services/auth.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';
import type { TranslationKey } from '../../../../../core/localization/translations';

import {
  createPlannerSettings,
  PLANNER_CITIES,
  PLANNER_MOODS,
} from '../../../../user/day-planner/constants/day-planner.constants';
import type {
  PlannerMood,
  PlannerSettings,
} from '../../../../user/day-planner/models/day-planner.model';

// ========================================
// REGISTRY CONTRACTS
// ========================================

type RegistryFilter = 'NeedsAttention' | 'All' | 'Verified';

interface RegistryItem {
  id: number;
  identityFingerprint: string;
  cityId: number;
  eventId?: number;
  sessionId?: number | null;
  representativeEventId?: number;
  representativeSessionId?: number | null;
  sourceIdentity: string;
  searchText?: string;
  isLocationOverride: boolean;
  status?: string;
  verificationStatus?: string;
  source?: string | null;
  verificationSource?: string | null;
  placeId: string | null;
  failureReason?: string | null;
  reviewNote?: string | null;
  rowVersion: string;
}

interface RegistryPage {
  items: RegistryItem[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

interface ReconciliationBatch {
  processedEvents: number;
  processedIdentities: number;
  affectedRows: number;
  lastEventId: number;
  hasMore: boolean;
  totalLegacyMappings: number;
  matchedLegacyKeys: string[];
  unmatchedLegacyKeys: string[];
}

interface ReconciliationSummary {
  processedEvents: number;
  processedIdentities: number;
  affectedRows: number;
  totalLegacyMappings: number;
  matchedLegacyKeys: string[];
  unmatchedLegacyKeys: string[];
}

type DiagnosticReport = Record<string, unknown>;

@Component({
  selector: 'app-admin-planner-locations',
  standalone: true,
  imports: [FormsModule, JsonPipe],
  templateUrl: './admin-planner-locations.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .surface {
        border: 1px solid var(--admin-border, #e7ddd3);
        border-radius: 1rem;
        background: var(--admin-surface, #ffffff);
      }

      .field {
        display: block;
        width: 100%;
        min-height: 2.75rem;
        padding: 0.625rem 0.75rem;
        border: 1px solid var(--admin-border, #e7ddd3);
        border-radius: 0.75rem;
        background: var(--admin-surface, #ffffff);
        color: inherit;
      }

      .field:focus-visible,
      button:focus-visible {
        outline: 2px solid #f0a15f;
        outline-offset: 2px;
      }

      .action {
        min-height: 2.75rem;
        padding: 0.625rem 1rem;
        border-radius: 0.75rem;
        font-size: 0.875rem;
        font-weight: 700;
      }

      .action:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .primary {
        background: #f07a24;
        color: #fff;
      }

      .secondary {
        border: 1px solid var(--admin-border, #e7ddd3);
        background: var(--admin-surface, #ffffff);
        color: inherit;
      }

      .diagnostics {
        max-height: 28rem;
        overflow: auto;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font-size: 0.75rem;
        line-height: 1.5;
      }
    `,
  ],
})
export class AdminPlannerLocationsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);

  private readonly endpoint = `${environment.apiBaseUrl}/admin/planner-locations`;

  // ========================================
  // REGISTRY STATE
  // ========================================

  protected readonly busy = signal(false);
  protected readonly operation = signal<'load' | 'reconcile' | 'review' | 'coverage' | null>(null);
  protected readonly error = signal<TranslationKey | null>(null);
  protected readonly notice = signal<TranslationKey | null>(null);

  protected readonly page = signal<RegistryPage | null>(null);
  protected readonly filter = signal<RegistryFilter>('NeedsAttention');
  protected readonly reconciliation = signal<ReconciliationSummary | null>(null);

  protected readonly reviewing = signal<RegistryItem | null>(null);
  protected readonly placeId = signal('');
  protected readonly reviewNote = signal('');
  protected readonly confirmIdentity = signal(false);

  private requestVersion = 0;

  // ========================================
  // COVERAGE SETTINGS
  // ========================================

  protected readonly cities = PLANNER_CITIES;
  protected readonly moods = PLANNER_MOODS;

  protected coverageSettings: PlannerSettings = {
    ...createPlannerSettings(this.tomorrowInCairo()),
    cityId: 2,
  };

  protected preferredCategories = '';

  protected readonly report = signal<DiagnosticReport | null>(null);

  protected readonly summaryMetrics = computed(() => {
    const report = this.report();

    if (!report) {
      return [];
    }

    const values: { key: string; value: number }[] = [];

    for (const [key, value] of Object.entries(report)) {
      if (typeof value === 'number') {
        values.push({ key, value });
      } else if (key === 'summary' && this.isRecord(value)) {
        for (const [summaryKey, summaryValue] of Object.entries(value)) {
          if (typeof summaryValue === 'number') {
            values.push({ key: summaryKey, value: summaryValue });
          }
        }
      }
    }

    return values;
  });

  protected readonly reportSections = computed(() => {
    const report = this.report();

    if (!report) {
      return [];
    }

    return Object.entries(report)
      .filter(([, value]) => Array.isArray(value))
      .map(([key, value]) => ({ key, rows: value as unknown[] }));
  });

  protected readonly canReview = computed(
    () =>
      this.reviewing() !== null &&
      this.confirmIdentity() &&
      this.reviewNote().trim().length > 0 &&
      !this.busy(),
  );

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.auth.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.requestVersion++;
      this.busy.set(false);
      this.operation.set(null);
      this.page.set(null);
      this.report.set(null);
      this.reconciliation.set(null);
      this.error.set(null);
      this.notice.set(null);
      this.clearReview();
    });

    this.load();
  }

  // ========================================
  // REGISTRY OPERATIONS
  // ========================================

  protected changeFilter(value: RegistryFilter): void {
    if (this.busy()) {
      return;
    }

    this.filter.set(value);
    this.load(1);
  }

  protected load(pageNumber = this.page()?.pageNumber ?? 1): void {
    this.run(
      'load',
      this.http.get<RegistryPage>(this.endpoint, {
        params: {
          filter: this.filter(),
          pageNumber,
          pageSize: 20,
        },
      }),
      (page) => {
        this.page.set(page);
        this.clearReview();
      },
    );
  }

  protected reconcileAll(): void {
    if (this.busy()) {
      return;
    }

    const empty: ReconciliationSummary = {
      processedEvents: 0,
      processedIdentities: 0,
      affectedRows: 0,
      totalLegacyMappings: 0,
      matchedLegacyKeys: [],
      unmatchedLegacyKeys: [],
    };

    this.reconciliation.set(null);

    const batch = (afterEventId: number): Observable<ReconciliationBatch> =>
      this.http.post<ReconciliationBatch>(`${this.endpoint}/reconcile`, null, {
        params: { afterEventId, batchSize: 100 },
      });

    let previousCursor = 0;

    const request = batch(0).pipe(
      expand((result) => {
        if (!result.hasMore) {
          return EMPTY;
        }

        if (result.lastEventId <= previousCursor) {
          throw new Error('Reconciliation cursor did not advance.');
        }

        previousCursor = result.lastEventId;

        return batch(result.lastEventId);
      }, 1),
      reduce(
        (summary, result): ReconciliationSummary => ({
          processedEvents: summary.processedEvents + result.processedEvents,
          processedIdentities: summary.processedIdentities + result.processedIdentities,
          affectedRows: summary.affectedRows + result.affectedRows,
          totalLegacyMappings: result.totalLegacyMappings,
          matchedLegacyKeys: [
            ...new Set([...summary.matchedLegacyKeys, ...result.matchedLegacyKeys]),
          ],
          unmatchedLegacyKeys: [
            ...new Set([...summary.unmatchedLegacyKeys, ...result.unmatchedLegacyKeys]),
          ],
        }),
        empty,
      ),
    );

    this.run('reconcile', request, (summary) => {
      this.reconciliation.set({
        ...summary,
        unmatchedLegacyKeys: summary.unmatchedLegacyKeys.filter(
          (key) => !summary.matchedLegacyKeys.includes(key),
        ),
      });

      this.load(1);
      this.notice.set('admin.plannerLocations.reconciled');
    });
  }

  // ========================================
  // ADMINISTRATIVE REVIEW
  // ========================================

  protected openReview(item: RegistryItem): void {
    if (this.busy()) {
      return;
    }

    this.reviewing.set(item);
    this.placeId.set(item.placeId ?? '');
    this.reviewNote.set('');
    this.confirmIdentity.set(false);
    this.error.set(null);
    this.notice.set(null);
  }

  protected clearReview(): void {
    this.reviewing.set(null);
    this.placeId.set('');
    this.reviewNote.set('');
    this.confirmIdentity.set(false);
  }

  protected saveReview(revoke: boolean): void {
    const item = this.reviewing();
    const placeId = this.placeId().trim();

    if (!item || !this.canReview() || (!revoke && !placeId)) {
      return;
    }

    this.run(
      'review',
      this.http.patch<void>(`${this.endpoint}/${item.id}/review`, {
        rowVersion: item.rowVersion,
        placeId: revoke ? null : placeId,
        note: this.reviewNote().trim(),
        confirmIdentity: this.confirmIdentity(),
        revoke,
      }),
      () => {
        this.clearReview();
        this.load();
        this.notice.set('admin.plannerLocations.saved');
      },
    );
  }

  // ========================================
  // COVERAGE REPORT
  // ========================================

  protected runCoverage(): void {
    if (this.busy()) {
      return;
    }

    const ids = this.preferredCategories
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .map(Number);

    const settings: PlannerSettings = {
      ...this.coverageSettings,
      preferredCategoryIds: [...new Set(ids)],
      startTime: this.normalizeTime(this.coverageSettings.startTime),
      endTime: this.normalizeTime(this.coverageSettings.endTime),
    };

    if (
      !settings.date ||
      !settings.startTime ||
      !settings.endTime ||
      settings.endTime <= settings.startTime ||
      !Number.isInteger(settings.people) ||
      settings.people < 1 ||
      settings.people > 20 ||
      ids.some((id) => !Number.isInteger(id) || id <= 0) ||
      settings.preferredCategoryIds.length > 50
    ) {
      this.error.set('admin.plannerLocations.invalidSettings');
      return;
    }

    this.report.set(null);

    this.run(
      'coverage',
      this.http.post<DiagnosticReport>(`${this.endpoint}/coverage`, settings),
      (report) => this.report.set(report),
    );
  }

  // ========================================
  // DISPLAY HELPERS
  // ========================================

  protected status(item: RegistryItem): string {
    const status = item.verificationStatus ?? item.status ?? '';

    switch (status.toLowerCase()) {
      case 'verified':
        return this.translation.t('admin.plannerLocations.verified');
      case 'pending':
        return this.translation.t('admin.plannerLocations.pending');
      case 'unresolved':
        return this.translation.t('admin.plannerLocations.unresolved');
      case 'revoked':
        return this.translation.t('admin.plannerLocations.revoked');
      default:
        return status || this.translation.t('common.unknown');
    }
  }

  protected moodLabel(code: string): string {
    return this.translation.t(`planner.mood.${code}` as TranslationKey);
  }

  protected metricLabel(value: string): string {
    // Preserve technical diagnostic names while making them readable.

    return value
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/^./, (character) => character.toUpperCase());
  }

  protected diagnosticTitle(value: unknown, index: number): string {
    if (!this.isRecord(value)) {
      return `#${index + 1}`;
    }

    const title =
      value['title'] ??
      value['name'] ??
      value['categoryName'] ??
      value['moodName'] ??
      value['category'] ??
      value['mood'];
    const id = value['eventId'] ?? value['id'];

    if (typeof title === 'string') {
      return id != null ? `${id} — ${title}` : title;
    }

    return `#${id ?? index + 1}`;
  }

  // ========================================
  // SESSION-SAFE REQUESTS
  // ========================================

  private run<T>(
    operation: 'load' | 'reconcile' | 'review' | 'coverage',
    request: Observable<T>,
    onSuccess: (value: T) => void,
  ): void {
    if (this.busy()) {
      return;
    }

    const session = this.auth.getSessionContext();
    const version = ++this.requestVersion;

    this.busy.set(true);
    this.operation.set(operation);
    this.error.set(null);
    this.notice.set(null);

    const isCurrent = () => version === this.requestVersion && this.auth.isCurrentSession(session);

    request
      .pipe(
        takeUntil(this.auth.sessionChanges$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (version === this.requestVersion) {
            this.busy.set(false);
            this.operation.set(null);
          }
        }),
      )
      .subscribe({
        next: (value) => {
          if (!isCurrent()) {
            return;
          }

          this.busy.set(false);
          this.operation.set(null);
          onSuccess(value);
        },
        error: (error: unknown) => {
          if (!isCurrent() || error instanceof SessionChangedError) {
            return;
          }

          this.error.set(
            error instanceof HttpErrorResponse && error.status === 409
              ? 'admin.plannerLocations.conflict'
              : 'admin.plannerLocations.failed',
          );
        },
      });
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private normalizeTime(value: string | null): string | null {
    if (!value) {
      return null;
    }

    return value.length === 5 ? `${value}:00` : value;
  }

  private tomorrowInCairo(): string {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(tomorrow);

    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}`;
  }
}
