import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';

import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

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
import { CalendarDateService } from '../../services/calendar-date.service';
import { CalendarSelectionService } from '../../services/calendar-selection.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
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
  bookingReference: string;
  dateKey: string | null;
  startTimestamp: number | null;
  endTimestamp: number | null;
  timeLabel: string | null;
  endTimeLabel: string | null;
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
// CALENDAR NAVIGATION CACHE
// ========================================

// Save navigation state only, not booking or payment data.
let cachedCalendarState: CalendarPageState | null = null;

const CALENDAR_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-my-calendar-page',
  standalone: true,
  imports: [
    CommonModule,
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

  readonly calendar = inject(CalendarSelectionService);

  // ========================================
  // USER SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  // ========================================
  // CALENDAR STATE
  // ========================================

  readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  readonly nowTimestamp = signal(Date.now());

  readonly currentMonth = signal(this.monthFromKey(this.initialDateKey()));

  readonly selectedKey = signal(this.initialDateKey());

  readonly entries = signal<CalendarEntry[]>([]);

  // ========================================
  // LOADING AND ERROR STATE
  // ========================================

  readonly loading = signal(false);
  readonly loadingMore = signal(false);

  readonly errorMessage = signal('');
  readonly warningMessage = signal('');

  // ========================================
  // BACKEND PAGINATION
  // ========================================

  readonly currentPage = signal(0);
  readonly hasMoreBookings = signal(true);

  private readonly bookingPageSize = 20;

  // ========================================
  // CALENDAR MANAGER PAGINATION
  // ========================================

  readonly managerPage = signal(1);
  readonly managerPageSize = 6;

  // ========================================
  // REQUEST AND LIFECYCLE STATE
  // ========================================

  private loadVersion = 0;
  private clock?: ReturnType<typeof setInterval>;

  private destroyed = false;

  // ========================================
  // TODAY AND SAVED EVENTS
  // ========================================

  readonly todayKey = computed(() => this.dates.getDateKey(this.nowTimestamp()));

  // Only confirmed events saved by the user
  // appear on the calendar.
  readonly savedEntries = computed(() => {
    const savedItems = this.calendar.selectedItems();

    return this.entries().filter((entry) =>
      savedItems.some(
        (saved) =>
          saved.bookingId === entry.bookingId && saved.bookingItemId === entry.bookingItemId,
      ),
    );
  });

  // Date-only bookings are valid calendar events.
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
  // CALENDAR MONTH
  // ========================================

  readonly monthTitle = computed(() => {
    const month = this.currentMonth();

    return new Date(
      Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1, 12),
    ).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    });
  });

  readonly calendarDays = computed<CalendarDay[]>(() => {
    const month = this.currentMonth();

    const year = month.getUTCFullYear();
    const monthIndex = month.getUTCMonth();

    const firstDay = new Date(Date.UTC(year, monthIndex, 1, 12));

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
  // SELECTED DATE EVENTS
  // ========================================

  readonly selectedEvents = computed(() =>
    this.scheduledEvents()
      .filter((entry) => entry.dateKey === this.selectedKey())
      .sort((a, b) => (a.startTimestamp ?? 0) - (b.startTimestamp ?? 0)),
  );

  readonly selectedDateTitle = computed(() => this.formatDateKey(this.selectedKey(), true));

  // ========================================
  // EVENT MANAGER COMPUTED VALUES
  // ========================================

  readonly sortedEntries = computed(() =>
    [...this.entries()].sort((a, b) => {
      const aDate = a.dateKey ?? '9999-12-31';
      const bDate = b.dateKey ?? '9999-12-31';

      const dateComparison = aDate.localeCompare(bDate);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return a.title.localeCompare(b.title);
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
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.destroyed = false;

    this.nowTimestamp.set(Date.now());

    const restored = this.restorePreviousState();

    void this.loadCalendar(restored ?? undefined);

    this.clock = setInterval(() => {
      this.nowTimestamp.set(Date.now());
    }, 30_000);
  }

  ngOnDestroy(): void {
    // Save navigation state before invalidating
    // any pending calendar loading operations.
    this.saveCurrentState();

    this.destroyed = true;
    this.loadVersion++;

    if (this.clock) {
      clearInterval(this.clock);
      this.clock = undefined;
    }
  }

  // ========================================
  // SESSION AND NAVIGATION CACHE
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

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

      managerPage: this.managerPage(),

      loadedBookingPage: this.currentPage(),

      savedAt: Date.now(),
    };
  }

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
  // CALENDAR LOADING
  // ========================================

  async loadCalendar(restore?: CalendarRestoreOptions): Promise<void> {
    const version = ++this.loadVersion;

    this.calendar.refresh();

    this.entries.set([]);
    this.currentPage.set(0);
    this.hasMoreBookings.set(true);

    // Preserve the restored month and selected day.
    // Restore manager pagination after fetching
    // the required booking records.
    this.managerPage.set(1);

    this.loading.set(true);
    this.errorMessage.set('');
    this.warningMessage.set('');

    try {
      const savedIds = [...new Set(this.calendar.selectedItems().map((item) => item.bookingId))];

      // Retrieve saved bookings even when they
      // are not included in the first API page.
      const savedDetails = await this.fetchBookings(savedIds);

      if (!this.isActiveLoad(version)) {
        return;
      }

      this.mergeBookings(savedDetails.bookings);

      if (savedDetails.failed > 0) {
        this.warningMessage.set('Some saved bookings could not be loaded.');
      }

      await this.fetchNextPage(version);

      if (!this.isActiveLoad(version)) {
        return;
      }

      if (restore) {
        await this.restoreManagerPagination(restore, version);
      }
    } catch (error) {
      if (!this.isActiveLoad(version)) {
        return;
      }

      console.error('Calendar loading error:', error);

      if (this.entries().length === 0) {
        this.errorMessage.set('Could not load your calendar. Please try again.');
      } else {
        this.warningMessage.set('Some calendar data could not be loaded. Please try refreshing.');
      }
    } finally {
      if (this.isActiveLoad(version)) {
        this.loading.set(false);
      }
    }
  }

  // ========================================
  // ACTIVE REQUEST CHECK
  // ========================================

  private isActiveLoad(version: number): boolean {
    return !this.destroyed && version === this.loadVersion && this.isSameSession();
  }

  // ========================================
  // RESTORE MANAGER PAGINATION
  // ========================================

  private async restoreManagerPagination(
    restore: CalendarRestoreOptions,
    version: number,
  ): Promise<void> {
    // Reload previously visited backend pages
    // and fetch any additional records needed
    // to restore the selected manager page.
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

      // Stop if the API request fails to prevent
      // repeatedly requesting the same page.
      if (this.currentPage() === previousPage) {
        break;
      }
    }

    if (!this.isActiveLoad(version)) {
      return;
    }

    // Keep the manager page within its valid
    // range if bookings were removed or changed.
    this.managerPage.set(Math.min(targetManagerPage, this.managerTotalPages()));
  }

  // ========================================
  // FETCH NEXT BOOKING PAGE
  // ========================================

  private async fetchNextPage(version: number): Promise<void> {
    if (!this.isActiveLoad(version) || !this.hasMoreBookings() || this.loadingMore()) {
      return;
    }

    this.loadingMore.set(true);

    try {
      const pageNumber = this.currentPage() + 1;

      const page = await firstValueFrom(
        this.bookingService.getBookings(pageNumber, this.bookingPageSize),
      );

      if (!this.isActiveLoad(version)) {
        return;
      }

      const confirmedIds = page.data
        .filter((booking) => booking.status.toLowerCase() === 'confirmed')
        .map((booking) => booking.bookingId);

      const details = await this.fetchBookings(confirmedIds);

      if (!this.isActiveLoad(version)) {
        return;
      }

      this.mergeBookings(details.bookings);

      this.currentPage.set(pageNumber);

      this.hasMoreBookings.set(pageNumber < page.totalPages);

      // Clear the previous error after a successful load.
      this.errorMessage.set('');

      if (details.failed > 0) {
        this.warningMessage.set('Some bookings could not be loaded. Try refreshing.');
      }
    } catch (error) {
      if (!this.isActiveLoad(version)) {
        return;
      }

      console.error('Failed to load bookings:', error);

      if (this.currentPage() === 0 && this.entries().length === 0) {
        this.errorMessage.set('Could not load your calendar. Please try again.');
      } else {
        this.warningMessage.set('Could not load more bookings. Please try again.');
      }
    } finally {
      if (version === this.loadVersion) {
        this.loadingMore.set(false);
      }
    }
  }

  // ========================================
  // FETCH BOOKING DETAILS
  // ========================================

  private async fetchBookings(ids: number[]): Promise<{
    bookings: BookingDetailsResponse[];
    failed: number;
  }> {
    const bookings: BookingDetailsResponse[] = [];
    let failed = 0;

    for (let index = 0; index < ids.length; index += 5) {
      const batch = ids.slice(index, index + 5);

      const results = await Promise.allSettled(
        batch.map((id) => firstValueFrom(this.bookingService.getBookingById(id))),
      );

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
  // MERGE BOOKING ENTRIES
  // ========================================

  private mergeBookings(bookings: BookingDetailsResponse[]): void {
    const map = new Map<string, CalendarEntry>();

    for (const entry of this.entries()) {
      map.set(this.entryKey(entry), entry);
    }

    for (const booking of bookings) {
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

    const end = item.sessionEndDateTime ? this.dates.parse(item.sessionEndDateTime) : null;

    return {
      bookingId: booking.bookingId,
      bookingItemId: item.bookingItemId,
      title: item.eventTitle,
      bookingReference: booking.bookingReference,

      dateKey: start?.dateKey ?? null,

      startTimestamp: start?.timestamp ?? null,

      endTimestamp: end?.timestamp ?? null,

      timeLabel: item.requiresTimeSlot ? (start?.timeLabel ?? null) : null,

      endTimeLabel: item.requiresTimeSlot ? (end?.timeLabel ?? null) : null,

      requiresTimeSlot: item.requiresTimeSlot,

      location: [item.venue, item.hall].filter(Boolean).join(', '),

      quantity: item.quantity,

      packageName: item.ticketPackageName,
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

    // Date-only events remain upcoming
    // throughout the booked day.
    if (!entry.requiresTimeSlot) {
      return this.dates.getDateKey(now) > entry.dateKey;
    }

    return now >= (entry.endTimestamp ?? entry.startTimestamp ?? Number.POSITIVE_INFINITY);
  }

  isSaved(entry: CalendarEntry): boolean {
    return this.calendar
      .selectedItems()
      .some(
        (saved) =>
          saved.bookingId === entry.bookingId && saved.bookingItemId === entry.bookingItemId,
      );
  }

  // ========================================
  // ADD / REMOVE CALENDAR EVENT
  // ========================================

  addEntry(entry: CalendarEntry): void {
    const success = this.calendar.add(entry.bookingId, entry.bookingItemId);

    if (!success) {
      this.feedback.error('Could not add event to calendar.', 'Calendar');
      return;
    }

    this.warningMessage.set('');

    this.feedback.success('Event added to My Calendar.', 'Calendar');
  }

  removeEntry(entry: CalendarEntry): void {
    const success = this.calendar.remove(entry.bookingId, entry.bookingItemId);

    if (!success) {
      this.feedback.error('Could not remove event from calendar.', 'Calendar');
      return;
    }

    this.warningMessage.set('');

    this.feedback.remove('Event removed from My Calendar.', 'Calendar');
  }

  // ========================================
  // MONTH AND DATE NAVIGATION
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

  formatEntryDate(entry: CalendarEntry): string {
    return entry.dateKey ? this.formatDateKey(entry.dateKey, false) : '';
  }

  // ========================================
  // MANAGER PAGINATION
  // ========================================

  previousManagerPage(): void {
    if (this.managerPage() > 1) {
      this.managerPage.update((page) => page - 1);
    }
  }

  async nextManagerPage(): Promise<void> {
    if (this.loading() || this.loadingMore()) {
      return;
    }

    // Move to the next page if it is already loaded.
    if (this.managerPage() < this.managerTotalPages()) {
      this.managerPage.update((page) => page + 1);
      return;
    }

    // Fetch additional bookings when required.
    while (this.hasMoreBookings() && !this.destroyed) {
      const previousPage = this.currentPage();

      await this.fetchNextPage(this.loadVersion);

      if (this.currentPage() === previousPage) {
        return;
      }

      if (this.managerPage() < this.managerTotalPages()) {
        this.managerPage.update((page) => page + 1);
        return;
      }
    }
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
    const [year, month, day] = key.split('-').map(Number);

    return new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString('en-US', {
      timeZone: 'UTC',

      weekday: longFormat ? 'long' : 'short',

      month: longFormat ? 'long' : 'short',

      day: 'numeric',
      year: 'numeric',
    });
  }

  private entryKey(entry: CalendarEntry): string {
    return `${entry.bookingId}:` + `${entry.bookingItemId}`;
  }

  private buildKey(year: number, month: number, day: number): string {
    return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
  }
}
