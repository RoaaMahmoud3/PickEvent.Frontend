import { NgClass } from '@angular/common';

import {
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { firstValueFrom, Subject, takeUntil } from 'rxjs';

import {
  LucideCalendarDays,
  LucideChevronLeft,
  LucideChevronRight,
  LucideClock3,
  LucideMapPin,
  LucideRefreshCw,
  LucideTicket,
  LucideTrash2,
} from '@lucide/angular';

import {
  BookingDetailsResponse,
  BookingItemDetailsResponse,
} from '../../../booking/models/booking.model';

import { BookingService } from '../../../booking/services/booking.service';
import { BookingDisplayService } from '../../../booking/services/booking-display.service';

import { CalendarDateService } from '../../services/calendar-date.service';
import { CalendarSelectionService } from '../../services/calendar-selection.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { AuthService } from '../../../../auth/services/auth.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

// ========================================
// CALENDAR INTERFACES
// ========================================

interface CalendarEntry {
  bookingId: number;
  bookingItemId: number;

  title: string;

  // Stable sorting value, independent of language.
  originalTitle: string;

  bookingReference: string;

  dateKey: string | null;

  startTimestamp: number | null;
  endTimestamp: number | null;

  requiresTimeSlot: boolean;

  location: string;

  quantity: number;

  packageName: string | null;
}

interface CalendarDay {
  key: string;
  number: number;

  inMonth: boolean;
  isToday: boolean;

  hasUpcoming: boolean;
  hasPast: boolean;

  eventCount: number;
}

interface CalendarPageState {
  userId: number;
  sessionVersion: number;

  monthKey: string;
  selectedKey: string;

  managerPage: number;
  loadedBookingPage: number;

  savedAt: number;
}

interface CalendarRestoreOptions {
  managerPage: number;
  loadedBookingPage: number;
}

// ========================================
// NAVIGATION CACHE
// ========================================

let cachedCalendarState: CalendarPageState | null = null;

const CALENDAR_CACHE_DURATION = 15 * 60 * 1000;

const WEEKDAY_KEYS: readonly TranslationKey[] = [
  'calendar.weekday.mon',
  'calendar.weekday.tue',
  'calendar.weekday.wed',
  'calendar.weekday.thu',
  'calendar.weekday.fri',
  'calendar.weekday.sat',
  'calendar.weekday.sun',
];

@Component({
  selector: 'app-my-calendar-page',
  standalone: true,
  imports: [
    NgClass,
    RouterLink,
    LucideCalendarDays,
    LucideChevronLeft,
    LucideChevronRight,
    LucideClock3,
    LucideMapPin,
    LucideRefreshCw,
    LucideTicket,
    LucideTrash2,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './my-calendar-page.component.html',
})
export class MyCalendarPageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly bookingService = inject(BookingService);

  private readonly dates = inject(CalendarDateService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly display = inject(BookingDisplayService);

  readonly calendar = inject(CalendarSelectionService);

  // ========================================
  // USER SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  // ========================================
  // CALENDAR STATE
  // ========================================

  readonly weekdays = computed(() => WEEKDAY_KEYS.map((key) => this.translation.t(key)));

  readonly nowTimestamp = signal(Date.now());

  readonly currentMonth = signal(this.monthFromKey(this.initialDateKey()));

  readonly selectedKey = signal(this.initialDateKey());

  readonly entries = signal<CalendarEntry[]>([]);

  // ========================================
  // LOADING AND ERROR STATE
  // ========================================

  readonly loading = signal(false);

  readonly loadingMore = signal(false);

  readonly errorMessage = signal<TranslationKey | null>(null);

  readonly warningMessage = signal<TranslationKey | null>(null);

  private readonly loadedLanguageVersion = signal<number | null>(null);

  readonly isLanguageCurrent = computed(
    () => this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  // ========================================
  // BACKEND PAGINATION
  // ========================================

  readonly currentPage = signal(0);

  readonly hasMoreBookings = signal(true);

  private readonly bookingPageSize = 20;

  // ========================================
  // MANAGER PAGINATION
  // ========================================

  readonly managerPage = signal(1);

  readonly managerPageSize = 6;

  // ========================================
  // REQUEST STATE
  // ========================================

  private loadVersion = 0;

  private cancelLoad$ = new Subject<void>();

  private requestedLanguageVersion: number | null = null;

  private pendingRestore: CalendarRestoreOptions | null = null;

  private clock?: ReturnType<typeof setInterval>;

  private initialized = false;

  private destroyed = false;

  // ========================================
  // TODAY AND SAVED EVENTS
  // ========================================

  readonly todayKey = computed(() => this.dates.getDateKey(this.nowTimestamp()));

  readonly savedEntries = computed(() => {
    const savedItems = this.calendar.selectedItems();

    return this.entries().filter((entry) =>
      savedItems.some(
        (saved) =>
          saved.bookingId === entry.bookingId && saved.bookingItemId === entry.bookingItemId,
      ),
    );
  });

  readonly scheduledEvents = computed(() =>
    this.savedEntries().filter((entry) => entry.dateKey !== null),
  );

  // ========================================
  // EVENT COUNTS
  // ========================================

  readonly upcomingCount = computed(
    () => this.scheduledEvents().filter((entry) => !this.isPast(entry)).length,
  );

  readonly pastCount = computed(
    () => this.scheduledEvents().filter((entry) => this.isPast(entry)).length,
  );

  readonly totalEvents = computed(() => this.savedEntries().length);

  // ========================================
  // MONTH TITLE
  // ========================================

  readonly monthTitle = computed(() => {
    const month = this.currentMonth();

    const key = this.buildKey(month.getUTCFullYear(), month.getUTCMonth() + 1, 1);

    return this.localeFormat.formatDateKey(key, {
      month: 'long',
      year: 'numeric',
    });
  });

  // ========================================
  // CALENDAR DAYS
  // ========================================

  readonly calendarDays = computed<CalendarDay[]>(() => {
    const month = this.currentMonth();

    const year = month.getUTCFullYear();

    const monthIndex = month.getUTCMonth();

    const firstDay = new Date(Date.UTC(year, monthIndex, 1, 12));

    // Preserve the Monday-first calendar.
    const offset = (firstDay.getUTCDay() + 6) % 7;

    const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0, 12)).getUTCDate();

    const cellCount = Math.ceil((offset + daysInMonth) / 7) * 7;

    const events = this.scheduledEvents();

    return Array.from({ length: cellCount }, (_, index): CalendarDay => {
      const date = new Date(Date.UTC(year, monthIndex, index - offset + 1, 12));

      const key = this.buildKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());

      const matching = events.filter((entry) => entry.dateKey === key);

      return {
        key,

        number: date.getUTCDate(),

        inMonth: date.getUTCFullYear() === year && date.getUTCMonth() === monthIndex,

        isToday: key === this.todayKey(),

        hasUpcoming: matching.some((entry) => !this.isPast(entry)),

        hasPast: matching.some((entry) => this.isPast(entry)),

        eventCount: matching.length,
      };
    });
  });

  // ========================================
  // SELECTED DAY
  // ========================================

  readonly selectedEvents = computed(() =>
    this.scheduledEvents()
      .filter((entry) => entry.dateKey === this.selectedKey())
      .sort((a, b) => (a.startTimestamp ?? 0) - (b.startTimestamp ?? 0)),
  );

  readonly selectedDateTitle = computed(() => this.formatDateKey(this.selectedKey(), true));

  // ========================================
  // CALENDAR MANAGER
  // ========================================

  readonly sortedEntries = computed(() =>
    [...this.entries()].sort((a, b) => {
      const aDate = a.dateKey ?? '9999-12-31';

      const bDate = b.dateKey ?? '9999-12-31';

      const dateComparison = aDate.localeCompare(bDate);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      // Avoid moving events between pages
      // simply because their title is translated.

      return (
        a.originalTitle.localeCompare(b.originalTitle, 'en') ||
        a.bookingId - b.bookingId ||
        a.bookingItemId - b.bookingItemId
      );
    }),
  );

  readonly managerTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.sortedEntries().length / this.managerPageSize)),
  );

  readonly paginatedEntries = computed(() => {
    const page = Math.min(this.managerPage(), this.managerTotalPages());

    const start = (page - 1) * this.managerPageSize;

    return this.sortedEntries().slice(start, start + this.managerPageSize);
  });

  readonly managerStart = computed(() =>
    this.sortedEntries().length === 0 ? 0 : (this.managerPage() - 1) * this.managerPageSize + 1,
  );

  readonly managerEnd = computed(() =>
    Math.min(this.managerPage() * this.managerPageSize, this.sortedEntries().length),
  );

  readonly canGoNextManager = computed(
    () => this.managerPage() < this.managerTotalPages() || this.hasMoreBookings(),
  );

  // ========================================
  // LANGUAGE EFFECT
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (
          !this.initialized ||
          !this.isSameSession() ||
          version === this.requestedLanguageVersion
        ) {
          return;
        }

        void this.loadCalendar();
      });
    });
  }

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.initialized = true;

    this.nowTimestamp.set(Date.now());

    const restored = this.restorePreviousState();

    void this.loadCalendar(restored ?? undefined);

    this.clock = setInterval(() => {
      this.nowTimestamp.set(Date.now());
    }, 30_000);
  }

  ngOnDestroy(): void {
    this.saveCurrentState();

    this.destroyed = true;

    this.loadVersion++;

    this.cancelLoad$.next();
    this.cancelLoad$.complete();

    if (this.clock !== undefined) {
      clearInterval(this.clock);

      this.clock = undefined;
    }
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      !this.destroyed &&
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // CACHE SAVING
  // ========================================

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    const month = this.currentMonth();

    const monthKey = this.buildKey(month.getUTCFullYear(), month.getUTCMonth() + 1, 1);

    cachedCalendarState = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      monthKey,

      selectedKey: this.selectedKey(),

      managerPage: this.pendingRestore?.managerPage ?? this.managerPage(),

      loadedBookingPage: this.pendingRestore?.loadedBookingPage ?? this.currentPage(),

      savedAt: Date.now(),
    };
  }

  // ========================================
  // CACHE RESTORATION
  // ========================================

  private restorePreviousState(): CalendarRestoreOptions | null {
    const cached = cachedCalendarState;

    if (!cached) {
      return null;
    }

    const expired = Date.now() - cached.savedAt > CALENDAR_CACHE_DURATION;

    const valid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      !expired;

    if (!valid) {
      cachedCalendarState = null;

      return null;
    }

    this.currentMonth.set(this.monthFromKey(cached.monthKey));

    this.selectedKey.set(cached.selectedKey);

    return {
      managerPage: Math.max(1, cached.managerPage),

      loadedBookingPage: Math.max(1, cached.loadedBookingPage),
    };
  }

  // ========================================
  // LOAD CALENDAR
  // ========================================

  async loadCalendar(restore?: CalendarRestoreOptions): Promise<void> {
    if (!this.isSameSession()) {
      return;
    }

    const target = restore ??
      this.pendingRestore ?? {
        managerPage: this.managerPage(),

        loadedBookingPage: Math.max(1, this.currentPage()),
      };

    this.pendingRestore = target;

    const version = ++this.loadVersion;

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    // Cancel previous calendar GET requests.
    this.cancelLoad$.next();
    this.cancelLoad$.complete();

    this.cancelLoad$ = new Subject<void>();

    this.calendar.refresh();

    this.loadedLanguageVersion.set(null);

    this.entries.set([]);

    this.currentPage.set(0);

    this.hasMoreBookings.set(true);

    this.managerPage.set(1);

    // An older request may have been cancelled
    // while loading another backend page.
    this.loadingMore.set(false);

    this.loading.set(true);

    this.errorMessage.set(null);

    this.warningMessage.set(null);

    try {
      const savedIds = [...new Set(this.calendar.selectedItems().map((item) => item.bookingId))];

      const savedDetails = await this.fetchBookings(savedIds, version);

      if (!this.isActiveLoad(version)) {
        return;
      }

      this.mergeBookings(savedDetails.bookings);

      if (savedDetails.failed > 0) {
        this.warningMessage.set('calendar.savedBookingsWarning');
      }

      await this.fetchNextPage(version);

      if (!this.isActiveLoad(version)) {
        return;
      }

      if (!this.errorMessage()) {
        await this.restoreManagerPagination(target, version);
      }

      if (!this.isActiveLoad(version)) {
        return;
      }

      if (!this.errorMessage()) {
        this.loadedLanguageVersion.set(languageVersion);

        this.pendingRestore = null;
      }
    } catch (error) {
      if (!this.isActiveLoad(version)) {
        return;
      }

      console.error('Calendar loading error:', error);

      if (this.entries().length === 0) {
        this.errorMessage.set('calendar.loadError');
      } else {
        this.warningMessage.set('calendar.partialDataWarning');

        this.loadedLanguageVersion.set(languageVersion);
      }
    } finally {
      if (this.isActiveLoad(version)) {
        this.loading.set(false);

        this.loadingMore.set(false);
      }
    }
  }

  // ========================================
  // ACTIVE REQUEST VALIDATION
  // ========================================

  private isActiveLoad(version: number): boolean {
    return (
      this.isSameSession() &&
      version === this.loadVersion &&
      this.requestedLanguageVersion === this.languageService.languageVersion()
    );
  }

  // ========================================
  // RESTORE MANAGER PAGINATION
  // ========================================

  private async restoreManagerPagination(
    restore: CalendarRestoreOptions,
    version: number,
  ): Promise<void> {
    const targetBackendPage = Math.max(1, restore.loadedBookingPage);

    const targetManagerPage = Math.max(1, restore.managerPage);

    while (
      this.isActiveLoad(version) &&
      this.hasMoreBookings() &&
      (this.currentPage() < targetBackendPage || this.managerTotalPages() < targetManagerPage)
    ) {
      const previousPage = this.currentPage();

      await this.fetchNextPage(version);

      if (!this.isActiveLoad(version)) {
        return;
      }

      if (this.currentPage() === previousPage) {
        break;
      }
    }

    if (!this.isActiveLoad(version)) {
      return;
    }

    this.managerPage.set(Math.min(targetManagerPage, this.managerTotalPages()));
  }

  // ========================================
  // FETCH NEXT BACKEND PAGE
  // ========================================

  private async fetchNextPage(version: number): Promise<void> {
    if (!this.isActiveLoad(version) || !this.hasMoreBookings() || this.loadingMore()) {
      return;
    }

    this.loadingMore.set(true);

    const cancel$ = this.cancelLoad$;

    try {
      const pageNumber = this.currentPage() + 1;

      const page = await firstValueFrom(
        this.bookingService.getBookings(pageNumber, this.bookingPageSize).pipe(takeUntil(cancel$)),
      );

      if (!this.isActiveLoad(version)) {
        return;
      }

      const confirmedIds = page.data
        .filter((booking) => booking.status.toLowerCase() === 'confirmed')
        .map((booking) => booking.bookingId);

      const details = await this.fetchBookings(confirmedIds, version);

      if (!this.isActiveLoad(version)) {
        return;
      }

      this.mergeBookings(details.bookings);

      this.currentPage.set(pageNumber);

      this.hasMoreBookings.set(pageNumber < page.totalPages);

      this.errorMessage.set(null);

      if (details.failed > 0) {
        this.warningMessage.set('calendar.bookingsWarning');
      }
    } catch (error) {
      if (!this.isActiveLoad(version)) {
        return;
      }

      console.error('Failed to load bookings:', error);

      if (this.currentPage() === 0 && this.entries().length === 0) {
        this.errorMessage.set('calendar.loadError');
      } else {
        this.warningMessage.set('calendar.loadMoreError');
      }
    } finally {
      if (this.isActiveLoad(version)) {
        this.loadingMore.set(false);
      }
    }
  }

  // ========================================
  // FETCH BOOKING DETAILS IN BATCHES
  // ========================================

  private async fetchBookings(
    ids: number[],
    version: number,
  ): Promise<{
    bookings: BookingDetailsResponse[];
    failed: number;
  }> {
    const bookings: BookingDetailsResponse[] = [];

    let failed = 0;

    const uniqueIds = [...new Set(ids)];

    const cancel$ = this.cancelLoad$;

    for (let index = 0; index < uniqueIds.length; index += 5) {
      if (!this.isActiveLoad(version)) {
        break;
      }

      const batch = uniqueIds.slice(index, index + 5);

      const results = await Promise.allSettled(
        batch.map((id) =>
          firstValueFrom(this.bookingService.getBookingById(id).pipe(takeUntil(cancel$))),
        ),
      );

      if (!this.isActiveLoad(version)) {
        break;
      }

      for (const result of results) {
        if (result.status === 'fulfilled') {
          bookings.push(result.value);
        } else {
          failed++;

          console.error('Could not load booking:', result.reason);
        }
      }
    }

    return {
      bookings,
      failed,
    };
  }

  // ========================================
  // MERGE BOOKINGS
  // ========================================

  private mergeBookings(bookings: BookingDetailsResponse[]): void {
    const map = new Map<string, CalendarEntry>();

    for (const entry of this.entries()) {
      map.set(this.entryKey(entry), entry);
    }

    for (const booking of bookings) {
      // Remove previous entries for this booking
      // before merging its latest response.

      for (const [key, entry] of map) {
        if (entry.bookingId === booking.bookingId) {
          map.delete(key);
        }
      }

      if (booking.status.toLowerCase() !== 'confirmed') {
        continue;
      }

      for (const item of booking.items) {
        const entry = this.toEntry(booking, item);

        map.set(this.entryKey(entry), entry);
      }
    }

    this.entries.set([...map.values()]);
  }

  // ========================================
  // MAP BOOKING TO CALENDAR ENTRY
  // ========================================

  private toEntry(
    booking: BookingDetailsResponse,
    item: BookingItemDetailsResponse,
  ): CalendarEntry {
    const start = this.dates.parse(item.sessionStartDateTime);

    const end = this.dates.parse(item.sessionEndDateTime);

    return {
      bookingId: booking.bookingId,

      bookingItemId: item.bookingItemId,

      title: this.display.eventTitle(item),

      originalTitle: item.eventTitle,

      bookingReference: booking.bookingReference,

      dateKey: start?.dateKey ?? null,

      startTimestamp: start?.timestamp ?? null,

      endTimestamp: end?.timestamp ?? null,

      requiresTimeSlot: item.requiresTimeSlot,

      location: this.display.location(item),

      quantity: item.quantity,

      packageName: this.display.packageName(item) || null,
    };
  }

  // ========================================
  // EVENT STATUS
  // ========================================

  isPast(entry: CalendarEntry): boolean {
    if (!entry.dateKey) {
      return false;
    }

    const now = this.nowTimestamp();

    if (!entry.requiresTimeSlot) {
      return this.dates.getDateKey(now) > entry.dateKey;
    }

    return now >= (entry.endTimestamp ?? entry.startTimestamp ?? Number.POSITIVE_INFINITY);
  }

  // ========================================
  // SAVED STATUS
  // ========================================

  isSaved(entry: CalendarEntry): boolean {
    return this.calendar.isSaved(entry.bookingId, entry.bookingItemId);
  }

  private canModifyEntry(entry: CalendarEntry): boolean {
    return (
      this.isSameSession() &&
      this.isLanguageCurrent() &&
      !this.loading() &&
      this.entries().some(
        (current) =>
          current.bookingId === entry.bookingId && current.bookingItemId === entry.bookingItemId,
      )
    );
  }

  // ========================================
  // ADD / REMOVE CALENDAR EVENT
  // ========================================

  addEntry(entry: CalendarEntry): void {
    if (!this.canModifyEntry(entry) || this.isSaved(entry)) {
      return;
    }

    const success = this.calendar.add(entry.bookingId, entry.bookingItemId);

    const title = this.translation.t('nav.calendar');

    if (!success) {
      this.feedback.error(this.translation.t('calendar.addError'), title);

      return;
    }

    this.feedback.success(this.translation.t('calendar.added'), title);
  }

  removeEntry(entry: CalendarEntry): void {
    if (!this.canModifyEntry(entry) || !this.isSaved(entry)) {
      return;
    }

    const success = this.calendar.remove(entry.bookingId, entry.bookingItemId);

    const title = this.translation.t('nav.calendar');

    if (!success) {
      this.feedback.error(this.translation.t('calendar.removeError'), title);

      return;
    }

    this.feedback.remove(this.translation.t('calendar.removed'), title);
  }

  // ========================================
  // MONTH NAVIGATION
  // ========================================

  previousMonth(): void {
    const month = this.currentMonth();

    this.currentMonth.set(
      new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1, 12)),
    );

    this.selectFirstDay();
  }

  nextMonth(): void {
    const month = this.currentMonth();

    this.currentMonth.set(
      new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1, 12)),
    );

    this.selectFirstDay();
  }

  goToToday(): void {
    this.nowTimestamp.set(Date.now());

    const today = this.initialDateKey();

    this.currentMonth.set(this.monthFromKey(today));

    this.selectedKey.set(today);
  }

  selectDay(day: CalendarDay): void {
    this.selectedKey.set(day.key);

    if (!day.inMonth) {
      this.currentMonth.set(this.monthFromKey(day.key));
    }
  }

  // ========================================
  // MANAGER PAGINATION
  // ========================================

  previousManagerPage(): void {
    if (this.loading() || this.loadingMore() || this.managerPage() <= 1) {
      return;
    }

    this.managerPage.update((page) => page - 1);
  }

  async nextManagerPage(): Promise<void> {
    if (this.loading() || this.loadingMore() || !this.isLanguageCurrent()) {
      return;
    }

    const version = this.loadVersion;

    if (this.managerPage() < this.managerTotalPages()) {
      this.managerPage.update((page) => page + 1);

      return;
    }

    while (this.hasMoreBookings() && this.isActiveLoad(version)) {
      const previousPage = this.currentPage();

      await this.fetchNextPage(version);

      if (!this.isActiveLoad(version) || this.currentPage() === previousPage) {
        return;
      }

      if (this.managerPage() < this.managerTotalPages()) {
        this.managerPage.update((page) => page + 1);

        return;
      }
    }
  }

  // ========================================
  // LOCALIZED DISPLAY HELPERS
  // ========================================

  formatEntryDate(entry: CalendarEntry): string {
    return entry.dateKey ? this.formatDateKey(entry.dateKey, false) : '';
  }

  formatEntryTime(timestamp: number | null): string {
    return timestamp !== null ? this.localeFormat.formatTime(timestamp) : '';
  }

  eventCountLabel(count: number): string {
    return this.translation.t(
      count === 1 ? 'calendar.eventCount.single' : 'calendar.eventCount.multiple',
      {
        count: this.localeFormat.formatNumber(count),
      },
    );
  }

  ticketCountLabel(count: number): string {
    return this.translation.t(
      count === 1 ? 'calendar.ticketCount.single' : 'calendar.ticketCount.multiple',
      {
        count: this.localeFormat.formatNumber(count),
      },
    );
  }

  dayAriaLabel(day: CalendarDay): string {
    return [
      this.formatDateKey(day.key, true),

      day.isToday ? this.translation.t('calendar.today') : '',

      this.eventCountLabel(day.eventCount),
    ]
      .filter(Boolean)
      .join(', ');
  }

  // ========================================
  // DATE HELPERS
  // ========================================

  private initialDateKey(): string {
    return this.dates.todayKey();
  }

  private monthFromKey(key: string): Date {
    const [year, month] = key.split('-').map(Number);

    return new Date(Date.UTC(year, month - 1, 1, 12));
  }

  private selectFirstDay(): void {
    const month = this.currentMonth();

    this.selectedKey.set(this.buildKey(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
  }

  private formatDateKey(key: string, longFormat: boolean): string {
    return this.localeFormat.formatDateKey(key, {
      weekday: longFormat ? 'long' : 'short',

      month: longFormat ? 'long' : 'short',

      day: 'numeric',

      year: 'numeric',
    });
  }

  private entryKey(entry: CalendarEntry): string {
    return `${entry.bookingId}:${entry.bookingItemId}`;
  }

  private buildKey(year: number, month: number, day: number): string {
    return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
  }
}
