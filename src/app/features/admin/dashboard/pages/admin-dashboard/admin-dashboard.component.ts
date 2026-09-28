import { Component, inject, OnInit, signal } from '@angular/core';
import {
  LucideBadgeDollarSign,
  LucideCalendarDays,
  LucideCircleCheckBig,
  LucideClock3,
  LucideCreditCard,
  LucideTicket,
  LucideUsers,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { DashboardStatisticsResponse } from '../../models/dashboard.model';
import { AdminDashboardService } from '../../services/admin-dashboard.service';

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
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css',
})
export class AdminDashboardComponent implements OnInit {
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly feedback = inject(UiFeedbackService);
  readonly statistics = signal<DashboardStatisticsResponse | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadStatistics();
  }

  private loadStatistics(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.dashboardService.getStatistics().subscribe({
      next: (statistics) => {
        this.statistics.set(statistics);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load dashboard statistics:', error);

        if (error.status === 401) {
          this.isLoading.set(false);
          return;
        }

        const message = error.error?.detail ?? 'Failed to load dashboard statistics.';

        this.errorMessage.set(message);
        this.feedback.error(message, 'Dashboard Error');
        this.isLoading.set(false);
      },
    });
  }
}
