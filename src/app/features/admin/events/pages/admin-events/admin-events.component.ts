import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormsModule } from '@angular/forms';

import { Router } from '@angular/router';

import {
  LucideArchive,
  LucideCalendarClock,
  LucideCalendarDays,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideSettings2,
  LucideTicket,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LanguageService } from '../../../../../core/services/language.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { AdminEventResponse, AdminIdNameResponse } from '../../models/admin-event.model';

import { AdminEventsService } from '../../services/admin-events.service';

import {
  ADMIN_CITIES,
  resolveAdminLookupName,
} from '../../../localization/helpers/admin-lookup.helper';

import { resolveLocalizedText } from '../../../../../shared/helpers/localized-text.helper';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    FormsModule,
    PaginationComponent,
    AdminHelpComponent,
    SkeletonComponent,
    ErrorStateComponent,
    LucideSearch,
    LucidePlus,
    LucidePencil,
    LucideSettings2,
    LucideCalendarDays,
    LucideArchive,
    LucideRotateCcw,
    LucideX,
    LucideCalendarClock,
    LucideTicket,
  ],
  templateUrl: './admin-events.component.html',
  styleUrl: './admin-events.component.css',
})
export class AdminEventsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly adminEventsService = inject(AdminEventsService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly events = signal<AdminEventResponse[]>([]);

  readonly isLoading = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  private requestId = 0;

  private requestedPage = 1;

  private appliedSearch = '';

  // ========================================
  // PAGINATION
  // ========================================

  readonly currentPage = signal(1);

  readonly totalPages = signal(1);

  readonly totalCount = signal(0);

  private readonly pageSize = 10;

  // ========================================
  // SEARCH
  // ========================================

  search = '';

  // ========================================
  // ARCHIVE STATE
  // ========================================

  readonly eventToArchive = signal<AdminEventResponse | null>(null);

  readonly isArchiving = signal(false);

  // ========================================
  // REACTIVATE STATE
  // ========================================

  readonly eventToReactivate = signal<AdminEventResponse | null>(null);

  readonly isReactivating = signal(false);

  readonly isMutating = computed(() => this.isArchiving() || this.isReactivating());

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => {
    const t = (key: TranslationKey) => this.translation.t(key);

    return [
      {
        title: t('admin.events.management'),

        items: [
          {
            title: t('admin.events.new'),
            description: t('admin.events.guide.new'),
          },
          {
            title: t('admin.events.edit'),
            description: t('admin.events.guide.edit'),
          },
          {
            title: t('admin.events.archiveEvent'),
            description: t('admin.events.guide.archive'),
          },
          {
            title: t('admin.events.reactivateEvent'),
            description: t('admin.events.guide.reactivate'),
          },
        ],
      },
      {
        title: t('admin.events.guide.bookingTitle'),

        items: [
          {
            title: t('admin.events.bookingConfiguration'),
            description: t('admin.events.guide.booking'),
          },
          {
            title: t('admin.events.recurrence'),
            description: t('admin.events.guide.recurrence'),
          },
          {
            title: t('admin.events.sessions'),
            description: t('admin.events.guide.sessions'),
          },
          {
            title: t('admin.events.ticketPackages'),
            description: t('admin.events.guide.packages'),
          },
        ],
      },
      {
        title: t('admin.events.guide.findingTitle'),

        items: [
          {
            title: t('common.search'),
            description: t('admin.events.guide.search'),
          },
          {
            title: t('admin.events.guide.paginationTitle'),
            description: t('admin.events.guide.pagination'),
          },
        ],
      },
    ];
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadEvents();
  }

  // ========================================
  // LOCALIZED CONTENT
  // ========================================

  displayTitle(event: AdminEventResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),

      event.title,

      event.titleAr,

      event.titleEn,
    );
  }

  displayCategory(event: AdminEventResponse): string {
    return resolveAdminLookupName(
      event.category,

      this.languageService.language(),
    );
  }

  displayCity(city: AdminIdNameResponse): string {
    const supportedCity = ADMIN_CITIES.find((item) => item.id === city.id);

    return resolveAdminLookupName(
      {
        ...city,

        nameAr: city.nameAr?.trim() || supportedCity?.nameAr,

        nameEn: city.nameEn?.trim() || supportedCity?.nameEn,
      },

      this.languageService.language(),
    );
  }

  // ========================================
  // LOCALIZED PRICE AND RATING
  // ========================================

  formatPrice(event: AdminEventResponse): string {
    return this.localeFormat.formatCurrency(
      event.price,

      event.currency,
    );
  }

  formatRating(event: AdminEventResponse): string {
    return this.localeFormat.formatNumber(
      event.averageRating ?? 0,

      {
        maximumFractionDigits: 2,
      },
    );
  }

  // ========================================
  // SEARCH EVENTS
  // ========================================

  onSearch(): void {
    if (this.isMutating()) {
      return;
    }

    const search = this.search.trim();

    if (search === this.appliedSearch && this.requestedPage === 1 && !this.errorKey()) {
      return;
    }

    this.appliedSearch = search;

    this.requestedPage = 1;

    this.loadEvents();
  }

  onSearchInput(value: string): void {
    this.search = value;

    if (value.trim() || this.isMutating() || !this.appliedSearch) {
      return;
    }

    this.search = '';

    this.appliedSearch = '';

    this.requestedPage = 1;

    this.loadEvents();
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(page: number): void {
    if (
      this.isMutating() ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > this.totalPages() ||
      (page === this.requestedPage && !this.errorKey())
    ) {
      return;
    }

    this.requestedPage = page;

    this.loadEvents();
  }

  // ========================================
  // EVENT NAVIGATION
  // ========================================

  createEvent(): void {
    void this.router.navigate(['/admin/events/new']);
  }

  editEvent(id: number): void {
    void this.router.navigate(['/admin/events', id, 'edit']);
  }

  openBookingConfiguration(id: number): void {
    void this.router.navigate(['/admin/events', id, 'booking-configuration']);
  }

  openRecurrence(id: number): void {
    void this.router.navigate(['/admin/events', id, 'recurrence']);
  }

  openSessions(id: number): void {
    void this.router.navigate(['/admin/events', id, 'sessions']);
  }

  openTicketPackages(id: number): void {
    void this.router.navigate(['/admin/events', id, 'ticket-packages']);
  }

  // ========================================
  // ARCHIVE MODAL
  // ========================================

  openArchiveModal(event: AdminEventResponse): void {
    if (
      this.isLoading() ||
      this.isMutating() ||
      this.eventToArchive() ||
      this.eventToReactivate() ||
      event.status !== 'Active'
    ) {
      return;
    }

    this.eventToArchive.set(event);
  }

  closeArchiveModal(): void {
    if (this.isArchiving()) {
      return;
    }

    this.eventToArchive.set(null);
  }

  // ========================================
  // ARCHIVE EVENT
  // ========================================

  confirmArchive(): void {
    const event = this.eventToArchive();

    if (!event || this.isMutating() || event.status !== 'Active') {
      return;
    }

    this.isArchiving.set(true);

    this.adminEventsService
      .archiveEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.eventToArchive.set(null);

          this.isArchiving.set(false);

          this.feedback.remove(this.translation.t('admin.events.archivedSuccess'));

          this.loadEvents();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to archive event:', error);

          this.isArchiving.set(false);

          const key = this.resolveErrorKey(error, 'admin.events.archiveError');

          this.feedback.error(this.translation.t(key));

          // The event may have been changed by another admin.
          if (error.status === 404) {
            this.eventToArchive.set(null);

            this.loadEvents();
          }
        },
      });
  }

  // ========================================
  // REACTIVATE MODAL
  // ========================================

  openReactivateModal(event: AdminEventResponse): void {
    if (
      this.isLoading() ||
      this.isMutating() ||
      this.eventToArchive() ||
      this.eventToReactivate() ||
      event.status !== 'Archived'
    ) {
      return;
    }

    this.eventToReactivate.set(event);
  }

  closeReactivateModal(): void {
    if (this.isReactivating()) {
      return;
    }

    this.eventToReactivate.set(null);
  }

  // ========================================
  // REACTIVATE EVENT
  // ========================================

  confirmReactivate(): void {
    const event = this.eventToReactivate();

    if (!event || this.isMutating() || event.status !== 'Archived') {
      return;
    }

    this.isReactivating.set(true);

    this.adminEventsService
      .reactivateEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.eventToReactivate.set(null);

          this.isReactivating.set(false);

          this.feedback.success(this.translation.t('admin.events.reactivatedSuccess'));

          this.loadEvents();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to reactivate event:', error);

          this.isReactivating.set(false);

          const key = this.resolveErrorKey(error, 'admin.events.reactivateError');

          this.feedback.error(this.translation.t(key));

          if (error.status === 404) {
            this.eventToReactivate.set(null);

            this.loadEvents();
          }
        },
      });
  }

  // ========================================
  // LOAD EVENTS
  // ========================================

  loadEvents(): void {
    if (this.isMutating()) {
      return;
    }

    const requestId = ++this.requestId;

    const pageNumber = this.requestedPage;

    this.isLoading.set(true);

    this.errorKey.set(null);

    this.adminEventsService
      .getEvents({
        search: this.appliedSearch || undefined,

        pageNumber,

        pageSize: this.pageSize,

        sort: 'newest',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.requestId) {
            return;
          }

          this.events.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(Math.max(response.totalPages, 1));

          this.totalCount.set(response.totalCount);

          this.requestedPage = response.currentPage;

          this.isLoading.set(false);

          this.errorKey.set(null);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.requestId) {
            return;
          }

          console.error('Failed to load admin events:', error);

          // Recover once if the requested page no longer exists.
          // A request for page one cannot trigger another recovery.
          if (pageNumber > 1 && error.error?.title === 'AdminEvent.PageOutOfRange') {
            this.requestedPage = 1;

            this.loadEvents();

            return;
          }

          this.isLoading.set(false);

          this.errorKey.set(this.resolveErrorKey(error, 'admin.events.loadError'));
        },
      });
  }

  // ========================================
  // RETRY EVENTS
  // ========================================

  retryLoad(): void {
    if (this.isLoading() || this.isMutating()) {
      return;
    }

    this.loadEvents();
  }

  // ========================================
  // ERROR LOCALIZATION
  // ========================================

  private resolveErrorKey(error: HttpErrorResponse, fallback: TranslationKey): TranslationKey {
    if (error.status === 401) {
      return 'admin.common.sessionExpired';
    }

    if (error.status === 403) {
      return 'admin.common.forbidden';
    }

    if (error.status === 404 && error.error?.title === 'Event.NotFound') {
      return 'admin.events.notFound';
    }

    return fallback;
  }
}
