import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormsModule } from '@angular/forms';

import { Router } from '@angular/router';

import { LucideEye, LucideReceiptText } from '@lucide/angular';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import type { AdminBookingListItem } from '../../models/admin-booking.model';

import { AdminBookingsService } from '../../services/admin-bookings.service';

import {
  adminOperationError,
  adminStatusKey,
  formatAdminDateTime,
  retryableAdminError,
  validAdminId,
} from '../../../localization/helpers/admin-operational.helper';

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [
    FormsModule,
    PaginationComponent,
    SkeletonComponent,
    ErrorStateComponent,
    LucideEye,
    LucideReceiptText,
  ],
  templateUrl: './admin-bookings.component.html',
  styleUrl: './admin-bookings.component.css',
})
export class AdminBookingsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly bookingsService = inject(AdminBookingsService);

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly languageService = inject(LanguageService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly bookings = signal<AdminBookingListItem[]>([]);

  readonly isLoading = signal(false);

  readonly canRetry = signal(false);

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

  private requestId = 0;

  // ========================================
  // FILTERS
  // ========================================

  status = '';

  readonly statuses = ['Pending', 'Confirmed', 'Expired'] as const;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadBookings();
  }

  // ========================================
  // STATUS FILTER
  // ========================================

  onStatusChange(): void {
    this.requestedPage = 1;

    this.loadBookings();
  }

  // ========================================
  // PAGINATION ACTION
  // ========================================

  onPageChange(page: number): void {
    if (
      !validAdminId(page) ||
      page > this.totalPages() ||
      (page === this.requestedPage && !this.errorMessage())
    ) {
      return;
    }

    this.requestedPage = page;

    this.loadBookings();
  }

  // ========================================
  // NAVIGATION
  // ========================================

  viewBooking(id: number): void {
    if (validAdminId(id)) {
      void this.router.navigate(['/admin/bookings', id]);
    }
  }

  // ========================================
  // LOAD BOOKINGS
  // ========================================

  loadBookings(): void {
    const requestId = ++this.requestId;

    const pageNumber = this.requestedPage;

    const status = this.status;

    this.isLoading.set(true);

    this.errorKey.set(null);

    this.canRetry.set(false);

    this.bookingsService
      .getBookings({
        pageNumber,

        pageSize: this.pageSize,

        status: status || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          // Ignore responses belonging to old
          // filters or pagination requests.

          if (requestId !== this.requestId) {
            return;
          }

          // Recover when the requested page is
          // no longer available.

          if (
            !response.data.length &&
            response.totalCount > 0 &&
            pageNumber > 1 &&
            pageNumber > response.totalPages
          ) {
            this.requestedPage = Math.max(1, response.totalPages);

            this.loadBookings();

            return;
          }

          this.bookings.set(response.data);

          this.currentPage.set(Math.max(1, response.currentPage));

          this.totalPages.set(Math.max(1, response.totalPages));

          this.totalCount.set(response.totalCount);

          this.requestedPage = this.currentPage();

          this.isLoading.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Booking list failed', error);

          this.isLoading.set(false);

          this.errorKey.set(adminOperationError(error, 'admin.ops.loadError'));

          this.canRetry.set(retryableAdminError(error));
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.canRetry() && !this.isLoading()) {
      this.loadBookings();
    }
  }

  // ========================================
  // LOCALIZED DISPLAY HELPERS
  // ========================================

  statusLabel(value: string | null): string {
    return this.translation.t(adminStatusKey(value));
  }

  dateTime(value: string): string {
    return (
      formatAdminDateTime(value, this.languageService.language(), 'utc') ||
      this.translation.t('common.notAvailable')
    );
  }
}
