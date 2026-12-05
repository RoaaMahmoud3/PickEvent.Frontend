import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  LucideBadgeDollarSign,
  LucideCalendarDays,
  LucideCircleCheckBig,
  LucideClock3,
  LucideCreditCard,
  LucideTicket,
  LucideUsers,
} from '@lucide/angular';

import { DashboardStatisticsResponse } from '../../models/dashboard.model';

import { AdminDashboardService } from '../../services/admin-dashboard.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    LucideCalendarDays,
    LucideCircleCheckBig,
    LucideUsers,
    LucideTicket,
    LucideCreditCard,
    LucideBadgeDollarSign,
    LucideClock3,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css',
})
export class AdminDashboardComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly dashboardService = inject(AdminDashboardService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly statistics = signal<DashboardStatisticsResponse | null>(null);

  readonly isLoading = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadStatistics();
  }

  // ========================================
  // LOAD STATISTICS
  // ========================================

  loadStatistics(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    this.errorKey.set(null);

    this.dashboardService
      .getStatistics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statistics) => {
          this.statistics.set(statistics);

          this.isLoading.set(false);

          this.errorKey.set(null);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to load dashboard statistics:', error);

          this.isLoading.set(false);

          this.statistics.set(null);

          this.errorKey.set(this.resolveErrorKey(error));
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadStatistics();
  }

  // ========================================
  // ERROR LOCALIZATION
  // ========================================

  private resolveErrorKey(error: HttpErrorResponse): TranslationKey {
    if (error.status === 401) {
      return 'admin.common.sessionExpired';
    }

    if (error.status === 403) {
      return 'admin.common.forbidden';
    }

    return 'admin.dashboard.loadError';
  }
}
