import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LucideMail, LucidePhone, LucideUserRound, LucideUsers } from '@lucide/angular';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminUser } from '../../models/admin-user.model';

import { AdminUsersService } from '../../services/admin-users.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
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

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly users = signal<AdminUser[]>([]);

  readonly isLoading = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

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
      (page === this.requestedPage && !this.errorKey())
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

    this.errorKey.set(null);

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

          // Recover if the requested page no longer exists.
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

          this.errorKey.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load admin users:', error);

          this.isLoading.set(false);

          this.errorKey.set(this.resolveErrorKey(error));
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
  // LOCALIZED DATE & TIME
  // ========================================

  formatJoinedDate(value: string): string {
    const timestamp = this.parseCreatedAt(value);

    return this.localeFormat.formatDate(timestamp, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  formatJoinedTime(value: string): string {
    const timestamp = this.parseCreatedAt(value);

    return this.localeFormat.formatTime(timestamp);
  }

  formatJoinedAt(value: string): string {
    const timestamp = this.parseCreatedAt(value);

    return this.localeFormat.formatDate(timestamp, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  private parseCreatedAt(value: string): number {
    const normalizedValue = value?.trim();

    if (!normalizedValue) {
      return Number.NaN;
    }

    // User creation timestamps are stored in UTC.
    // SQL Server may return a timestamp without an explicit offset.
    // Preserve existing UTC or offset information when provided.
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(normalizedValue)
      ? normalizedValue
      : `${normalizedValue}Z`;

    return Date.parse(normalized);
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

    return 'admin.users.loadError';
  }
}
