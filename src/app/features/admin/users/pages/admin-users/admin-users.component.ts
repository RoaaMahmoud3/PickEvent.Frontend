import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { LucideMail, LucidePhone, LucideUserRound, LucideUsers } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { AdminUser } from '../../models/admin-user.model';
import { AdminUsersService } from '../../services/admin-users.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [DatePipe, PaginationComponent, LucideMail, LucidePhone, LucideUserRound, LucideUsers],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css',
})
export class AdminUsersComponent implements OnInit {
  private readonly usersService = inject(AdminUsersService);
  private readonly feedback = inject(UiFeedbackService);

  readonly users = signal<AdminUser[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  ngOnInit(): void {
    this.loadUsers();
  }

  onPageChange(page: number): void {
    if (page === this.currentPage()) return;

    this.currentPage.set(page);
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.usersService
      .getUsers({
        pageNumber: this.currentPage(),
        pageSize: 20,
      })
      .subscribe({
        next: (response) => {
          this.users.set(response.data);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          const message = this.getErrorMessage(error, 'Failed to load users.');

          this.errorMessage.set(message);
          this.feedback.error(message);
          this.isLoading.set(false);
        },
      });
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') {
        return firstError;
      }
    }

    if (typeof error.error?.title === 'string') {
      return error.error.title;
    }

    return fallback;
  }
}
