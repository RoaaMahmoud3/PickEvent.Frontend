import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ActivatedRoute, Router } from '@angular/router';

import { distinctUntilChanged, map } from 'rxjs';

import {
  LucideArrowLeft,
  LucideCalendarDays,
  LucidePackage,
  LucideReceiptText,
  LucideTicket,
  LucideUserRound,
} from '@lucide/angular';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import type { AdminBookingDetails } from '../../models/admin-booking.model';

import { AdminBookingsService } from '../../services/admin-bookings.service';

import {
  adminOperationError,
  adminStatusKey,
  formatAdminDateTime,
  retryableAdminError,
  validAdminId,
} from '../../../localization/helpers/admin-operational.helper';

@Component({
  selector: 'app-admin-booking-details',
  standalone: true,
  imports: [
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCalendarDays,
    LucidePackage,
    LucideReceiptText,
    LucideTicket,
    LucideUserRound,
  ],
  templateUrl: './admin-booking-details.component.html',
  styleUrl: './admin-booking-details.component.css',
})
export class AdminBookingDetailsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly route = inject(ActivatedRoute);

  private readonly router = inject(Router);

  private readonly bookingsService = inject(AdminBookingsService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly languageService = inject(LanguageService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly booking = signal<AdminBookingDetails | null>(null);

  readonly isLoading = signal(false);

  readonly canRetry = signal(false);

  // ========================================
  // ERROR STATE
  // ========================================

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private bookingId: number | null = null;

  private requestId = 0;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),

        distinctUntilChanged(),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((raw) => {
        // Invalidate pending responses when
        // navigating to another booking.

        ++this.requestId;

        this.bookingId = null;

        this.booking.set(null);

        this.errorKey.set(null);

        this.canRetry.set(false);

        this.isLoading.set(false);

        const id = Number(raw);

        if (!validAdminId(id)) {
          this.errorKey.set('admin.ops.invalidId');

          return;
        }

        this.bookingId = id;

        this.loadBooking();
      });
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    void this.router.navigate(['/admin/bookings']);
  }

  // ========================================
  // LOAD BOOKING DETAILS
  // ========================================

  loadBooking(): void {
    const id = this.bookingId;

    if (id === null || this.isLoading()) {
      return;
    }

    const requestId = ++this.requestId;

    this.isLoading.set(true);

    this.errorKey.set(null);

    this.canRetry.set(false);

    this.bookingsService
      .getBookingById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (booking) => {
          if (requestId !== this.requestId || id !== this.bookingId) {
            return;
          }

          // Preserve the historical booking data
          // returned by the booking API.

          this.booking.set(booking);

          this.isLoading.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId || id !== this.bookingId) {
            return;
          }

          console.error('Booking details failed', error);

          this.booking.set(null);

          this.isLoading.set(false);

          const key: TranslationKey =
            error.status === 404
              ? 'admin.ops.bookingNotFound'
              : error.status === 400
                ? 'admin.ops.invalidBooking'
                : adminOperationError(error, 'admin.ops.loadError');

          this.errorKey.set(key);

          this.canRetry.set(retryableAdminError(error));
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.canRetry() && !this.isLoading()) {
      this.loadBooking();
    }
  }

  // ========================================
  // STATUS LOCALIZATION
  // ========================================

  statusLabel(value: string | null): string {
    return this.translation.t(adminStatusKey(value));
  }

  // ========================================
  // DATE & TIME FORMATTING
  // ========================================

  dateTime(value: string | null, kind: 'utc' | 'wall' = 'utc'): string {
    return (
      formatAdminDateTime(value, this.languageService.language(), kind) ||
      this.translation.t('common.notAvailable')
    );
  }
}
