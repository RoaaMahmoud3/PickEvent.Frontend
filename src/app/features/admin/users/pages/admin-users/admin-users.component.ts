import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LucideMail, LucidePhone, LucideUserRound, LucideUsers } from '@lucide/angular';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminUser } from '../../models/admin-user.model';
import { AdminUsersService } from '../../services/admin-users.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    DatePipe,
    PaginationComponent,
    SkeletonComponent,
    ErrorStateComponent,
    LucideMail,
    LucidePhone,
    LucideUserRound,
    LucideUsers,
  ],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css',
})
export class AdminUsersComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly usersService = inject(AdminUsersService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly users = signal<AdminUser[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // ========================================
  // PAGINATION
  // ========================================

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  private readonly pageSize = 20;
  private requestedPage = 1;

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private requestId = 0;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadUsers();
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(page: number): void {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > this.totalPages() ||
      (page === this.requestedPage && !this.errorMessage())
    ) {
      return;
    }

    this.requestedPage = page;
    this.loadUsers();
  }

  // ========================================
  // LOAD USERS
  // ========================================

  loadUsers(): void {
    const requestId = ++this.requestId;
    const pageNumber = this.requestedPage;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.usersService
      .getUsers({
        pageNumber,
        pageSize: this.pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.requestId) {
            return;
          }

          // Recover if the requested page no longer exists
          if (
            response.data.length === 0 &&
            response.totalCount > 0 &&
            pageNumber > response.totalPages
          ) {
            this.requestedPage = Math.max(1, response.totalPages);

            this.loadUsers();
            return;
          }

          this.users.set(response.data);
          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);

          this.requestedPage = response.currentPage;

          this.isLoading.set(false);
          this.errorMessage.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load admin users:', error);

          this.isLoading.set(false);

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load users. Please try again.'),
          );
        },
      });
  }

  // ========================================
  // RETRY USERS
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadUsers();
  }

  // ========================================
  // ERROR HELPERS
  // ========================================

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
