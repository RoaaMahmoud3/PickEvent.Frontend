import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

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

  // ========================================
  // PAGE STATE
  // ========================================

  readonly statistics = signal<DashboardStatisticsResponse | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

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
    this.errorMessage.set(null);

    this.dashboardService
      .getStatistics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statistics) => {
          this.statistics.set(statistics);

          this.isLoading.set(false);
          this.errorMessage.set(null);
        },

        error: (error) => {
          console.error('Failed to load dashboard statistics:', error);

          this.isLoading.set(false);
          this.statistics.set(null);

          if (error.status === 401) {
            this.errorMessage.set('Your session has expired. Please sign in again.');
            return;
          }

          this.errorMessage.set('Could not load dashboard statistics. Please try again.');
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
}
