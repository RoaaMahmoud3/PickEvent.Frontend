import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideHeart } from '@lucide/angular';
import { Observable, Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import {
  EventBookingConfigurationResponse,
  EventLookup,
  EventResponse,
  EventSessionResponse,
  EventTicketPackageResponse,
} from '../../models/event.model';

import { EventsService } from '../../services/events.service';
import { BasketService } from '../../../basket/services/basket.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';
import { CalendarDateService } from '../../../calendar/services/calendar-date.service';
import { ReviewsSectionComponent } from '../../../reviews/pages/reviews-section/reviews-section.component';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { EventDisplayService } from '../../services/event-display.service';

// ==========================================
// INTERFACES
// ==========================================

interface AvailableDate {
  dateKey: string;
}

interface OpeningHour {
  key: string;
  label: string;
  value: string;
}

interface PackageExtraDetails {
  durationMinutes: number | null;
  peopleIncluded: number | null;
  credits: number | null;
  isRechargeable: boolean | null;
}

interface EventDetailsSelectionState {
  userId: number;
  sessionVersion: number;
  eventId: number;

  selectedDate: string | null;
  selectedSessionId: number | null;
  selectedPackageId: number | null;
  quantity: number;

  savedAt: number;
}

type RequestType = 'event' | 'sessions' | 'packages' | 'configuration';

// ==========================================
// SELECTION CACHE
// ==========================================

let cachedEventDetailsSelection: EventDetailsSelectionState | null = null;

const EVENT_DETAILS_CACHE_DURATION = 15 * 60 * 1000;

const OPENING_HOUR_KEYS: Readonly<Record<string, TranslationKey>> = {
  saturday: 'eventDetails.days.saturday',
  sunday: 'eventDetails.days.sunday',
  monday: 'eventDetails.days.monday',
  tuesday: 'eventDetails.days.tuesday',
  wednesday: 'eventDetails.days.wednesday',
  thursday: 'eventDetails.days.thursday',
  friday: 'eventDetails.days.friday',
  daily: 'eventDetails.days.daily',
  weekdays: 'eventDetails.days.weekdays',
  weekends: 'eventDetails.days.weekends',
  hours: 'eventDetails.hours',
};

@Component({
  selector: 'app-event-details-page',
  standalone: true,
  imports: [
    RouterLink,
    LucideHeart,
    ReviewsSectionComponent,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './event-details-page.component.html',
  styleUrl: './event-details-page.component.css',
})
export class EventDetailsPageComponent implements OnInit, OnDestroy {
  // ==========================================
  // DEPENDENCIES
  // ==========================================

  private readonly route = inject(ActivatedRoute);
  private readonly eventsService = inject(EventsService);
  private readonly eventDisplay = inject(EventDisplayService);
  private readonly basketService = inject(BasketService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);
  private readonly calendarDate = inject(CalendarDateService);

  readonly translation = inject(TranslationService);
  readonly localeFormat = inject(LocaleFormatService);

  // ==========================================
  // SESSION AND PAGE STATE
  // ==========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private pageEventId = Number(this.route.snapshot.paramMap.get('id'));

  get pageEventIdIsValid(): boolean {
    return Number.isSafeInteger(this.pageEventId) && this.pageEventId > 0;
  }

  private initialized = false;
  private destroyed = false;
  private hasTrackedView = false;

  private handledLanguageVersion = this.languageService.languageVersion();

  private pendingRestoration: EventDetailsSelectionState | null = null;

  private sessionsLoaded = false;
  private configurationLoaded = false;

  private readonly requests = new Map<RequestType, Subscription>();

  private readonly requestVersions: Record<RequestType, number> = {
    event: 0,
    sessions: 0,
    packages: 0,
    configuration: 0,
  };

  private favoriteRevision = 0;

  private readonly eventLanguageVersion = signal<number | null>(null);

  // ==========================================
  // IMAGE HELPERS
  // ==========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ==========================================
  // EVENT DATA
  // ==========================================

  readonly event = signal<EventResponse | null>(null);

  readonly sessions = signal<EventSessionResponse[]>([]);

  readonly ticketPackages = signal<EventTicketPackageResponse[]>([]);

  readonly bookingConfiguration = signal<EventBookingConfigurationResponse | null>(null);

  readonly isEventLoading = signal(true);

  readonly eventError = signal<TranslationKey | null>(null);

  readonly isEventLanguageCurrent = computed(
    () => this.eventLanguageVersion() === this.languageService.languageVersion(),
  );

  // ==========================================
  // LOCALIZED EVENT DISPLAY
  // ==========================================

  readonly displayTitle = computed(() => {
    const event = this.event();

    return this.displayText(event?.displayTitle, event?.title);
  });

  readonly displayDescription = computed(() => {
    const event = this.event();

    const originalDescription = event?.description ?? '';

    const normalized = originalDescription.toLowerCase();

    if (normalized.includes('not provided') || normalized.includes('source file')) {
      return '';
    }

    return this.displayText(event?.displayDescription, event?.description);
  });

  readonly displayVenue = computed(() => {
    const event = this.event();

    return event ? this.eventDisplay.venue(event) : '';
  });

  readonly displayHall = computed(() => {
    const event = this.event();

    return event ? this.eventDisplay.hall(event) : '';
  });

  readonly displayAddress = computed(() => {
    const event = this.event();

    return this.displayText(event?.displayAddress, event?.address);
  });

  readonly displayCategory = computed(() => this.getLookupName(this.event()?.category));

  readonly displayCity = computed(() => this.getLookupName(this.event()?.city));

  readonly displayArea = computed(() => this.getLookupName(this.event()?.area));

  readonly displayOrganizer = computed(() => this.getLookupName(this.event()?.organizer));

  // ==========================================
  // BOOKING DATA STATE
  // ==========================================

  readonly isSessionsLoading = signal(true);
  readonly isPackagesLoading = signal(true);
  readonly isConfigurationLoading = signal(true);

  readonly sessionsError = signal<TranslationKey | null>(null);

  readonly packagesError = signal<TranslationKey | null>(null);

  readonly configurationError = signal<TranslationKey | null>(null);

  readonly isBookingDataLoading = computed(
    () => this.isSessionsLoading() || this.isPackagesLoading() || this.isConfigurationLoading(),
  );

  readonly bookingDataError = computed(
    () => this.sessionsError() || this.packagesError() || this.configurationError(),
  );

  // ==========================================
  // BOOKING SELECTION
  // ==========================================

  readonly selectedDate = signal<string | null>(null);

  readonly selectedSessionId = signal<number | null>(null);

  readonly selectedPackageId = signal<number | null>(null);

  readonly quantity = signal(1);

  readonly isAddingToBasket = signal(false);

  readonly isUpdatingFavorite = computed(() => {
    const event = this.event();

    return event !== null && this.favoritesService.isUpdatingFavorite(event.id);
  });

  readonly ticketPackagesLoaded = signal(false);

  // ==========================================
  // PRICING CONFIGURATION
  // ==========================================

  readonly pricingType = computed(
    () => this.bookingConfiguration()?.pricingType?.replaceAll('_', '').toLowerCase() ?? '',
  );

  readonly isPerPerson = computed(() =>
    ['perperson', 'perpersonpergame'].includes(this.pricingType()),
  );

  readonly isPerSession = computed(() => this.pricingType() === 'persession');

  readonly minimumQuantity = computed(() => {
    if (!this.isPerPerson()) {
      return 1;
    }

    return this.bookingConfiguration()?.minPeople ?? 1;
  });

  // ==========================================
  // SESSION DATE INDEX
  // ==========================================

  private readonly sessionDates = computed(() => {
    const result = new Map<
      number,
      {
        dateKey: string;
        timestamp: number;
      }
    >();

    for (const session of this.sessions()) {
      const parsed = this.calendarDate.parse(session.startDateTime);

      if (parsed) {
        result.set(session.id, {
          dateKey: parsed.dateKey,
          timestamp: parsed.timestamp,
        });
      }
    }

    return result;
  });

  // ==========================================
  // AVAILABLE DATES
  // ==========================================

  readonly availableDates = computed<AvailableDate[]>(() => {
    const startKey = this.calendarDate.todayKey();

    const [year, month, day] = startKey.split('-').map(Number);

    const endDate = new Date(Date.UTC(year, month - 1, day));

    endDate.setUTCMonth(endDate.getUTCMonth() + 1);

    const endKey = endDate.toISOString().slice(0, 10);

    const uniqueDates = new Set<string>();

    for (const session of this.sessions()) {
      const dateKey = this.getSessionDateKey(session);

      if (!dateKey || dateKey < startKey || dateKey > endKey) {
        continue;
      }

      uniqueDates.add(dateKey);
    }

    return [...uniqueDates].sort().map((dateKey) => ({ dateKey }));
  });

  // ==========================================
  // DATE SESSIONS
  // ==========================================

  readonly selectedDateSessions = computed(() => {
    const dateKey = this.selectedDate();

    if (!dateKey) {
      return [];
    }

    return this.sessions()
      .filter((session) => this.getSessionDateKey(session) === dateKey)
      .sort((a, b) => this.getSessionTimestamp(a) - this.getSessionTimestamp(b));
  });

  readonly selectedSession = computed(() => {
    const sessionId = this.selectedSessionId();

    if (sessionId === null) {
      return null;
    }

    return this.sessions().find((session) => session.id === sessionId) ?? null;
  });

  // ==========================================
  // SELECTED PACKAGE
  // ==========================================

  readonly selectedPackage = computed(() => {
    const packageId = this.selectedPackageId();

    if (packageId === null) {
      return null;
    }

    return this.availableTicketPackages().find((item) => item.id === packageId) ?? null;
  });

  // ==========================================
  // AVAILABLE QUANTITY
  // ==========================================

  readonly availableQuantity = computed(() => {
    const packageItem = this.selectedPackage();
    const session = this.selectedSession();

    if (packageItem && session) {
      return Math.min(packageItem.availableTickets, session.availableTickets);
    }

    if (packageItem) {
      return packageItem.availableTickets;
    }

    if (session) {
      return session.availableTickets;
    }

    return this.event()?.availableTickets ?? 0;
  });

  readonly maximumQuantity = computed(() => {
    const available = this.availableQuantity();

    if (!this.isPerPerson()) {
      return available;
    }

    const maxPeople = this.bookingConfiguration()?.maxPeople;

    if (maxPeople === null || maxPeople === undefined) {
      return available;
    }

    return Math.min(maxPeople, available);
  });

  readonly availabilityBelowMinimum = computed(
    () => this.isPerPerson() && this.availableQuantity() < this.minimumQuantity(),
  );

  // ==========================================
  // BOOKING STEPS
  // ==========================================

  readonly dateStepComplete = computed(() => this.selectedDate() !== null);

  readonly timeStepComplete = computed(() => {
    if (!this.bookingConfiguration()?.requiresTimeSlot) {
      return this.dateStepComplete() && this.selectedSession() !== null;
    }

    return this.selectedSessionId() !== null;
  });

  readonly packageRequired = computed(
    () =>
      this.bookingConfiguration()?.requiresPackage === true ||
      this.selectedSession()?.isBookableSeparately === false,
  );

  readonly packageStepVisible = computed(
    () =>
      this.timeStepComplete() &&
      (this.packageRequired() || this.availableTicketPackages().length > 0),
  );

  readonly packageStepComplete = computed(() => {
    if (!this.ticketPackagesLoaded() || !this.timeStepComplete()) {
      return false;
    }

    if (this.availableTicketPackages().length === 0) {
      // No compatible mandatory package must never fall back to the event/session price.
      return (
        this.bookingConfiguration()?.requiresPackage === false &&
        !this.packageRequired() &&
        this.ticketPackages().every((item) => item.availability?.isValid === true)
      );
    }

    const selectedPackage = this.selectedPackage();

    return (
      selectedPackage !== null &&
      selectedPackage.availableTickets > 0 &&
      this.availableTicketPackages().some((item) => item.id === selectedPackage.id)
    );
  });

  readonly quantityStepVisible = computed(() => this.packageStepComplete());

  readonly summaryVisible = computed(
    () =>
      this.isEventLanguageCurrent() &&
      !this.isBookingDataLoading() &&
      !this.bookingDataError() &&
      this.quantityStepVisible() &&
      !this.availabilityBelowMinimum() &&
      this.quantity() >= this.minimumQuantity() &&
      this.quantity() <= this.maximumQuantity(),
  );

  // ==========================================
  // PRICE CALCULATION
  // ==========================================

  readonly selectedUnitPrice = computed(() => {
    const packageItem = this.selectedPackage();

    if (packageItem) {
      return packageItem.price;
    }

    const session = this.selectedSession();

    if (session?.price !== null && session?.price !== undefined) {
      return session.price;
    }

    return this.event()?.price ?? 0;
  });

  readonly selectedTotalPrice = computed(() => this.selectedUnitPrice() * this.quantity());

  // ==========================================
  // EVENT DURATION
  // ==========================================

  readonly eventDuration = computed<string | null>(() => {
    const configuredDuration = this.bookingConfiguration()?.durationMinutes;

    if (configuredDuration) {
      return this.formatDuration(configuredDuration);
    }

    const session = this.sessions().find((item) => item.endDateTime !== null);

    if (!session?.endDateTime) {
      return null;
    }

    const start = this.calendarDate.parse(session.startDateTime);

    const end = this.calendarDate.parse(session.endDateTime);

    if (!start || !end) {
      return null;
    }

    const minutes = (end.timestamp - start.timestamp) / 60000;

    return minutes > 0 ? this.formatDuration(minutes) : null;
  });

  // ==========================================
  // OPENING HOURS
  // ==========================================

  readonly openingHours = computed<OpeningHour[]>(() => {
    const json = this.bookingConfiguration()?.openingHoursJson;

    if (!json) {
      return [];
    }

    const fallback = (value: string): OpeningHour[] => [
      {
        key: 'hours',
        label: this.translation.t('eventDetails.hours'),
        value,
      },
    ];

    try {
      const parsed: unknown = JSON.parse(json);

      if (typeof parsed === 'string') {
        return fallback(parsed);
      }

      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return [];
      }

      return Object.entries(parsed).map(([key, value]) => ({
        key,
        label: this.getOpeningHourLabel(key),
        value: String(value),
      }));
    } catch {
      return fallback(json);
    }
  });

  // ==========================================
  // BOOKING EXTRA DETAILS
  // ==========================================

  readonly bookingExtraDetails = computed(() => {
    const configuration = this.bookingConfiguration();

    const details = this.parseDetails(
      configuration?.displayDetailsJson,
      configuration?.detailsJson,
    );

    return {
      activityType: details['activity_type'] ?? null,
      includes: details['includes'] ?? null,
    };
  });

  // ==========================================
  // PACKAGE AVAILABILITY
  // ==========================================

  readonly availableTicketPackages = computed(() => {
    const session = this.selectedSession();
    const dateKey = session ? this.getSessionDateKey(session) : null;
    const weekday = dateKey ? new Date(dateKey + 'T00:00:00Z').getUTCDay() : null;

    return this.ticketPackages().filter((packageItem) => {
      const availability = packageItem.availability;

      // Operational eligibility comes from canonical server data, not translated descriptions.
      if (!availability?.isValid || packageItem.status.toLowerCase() !== 'active') {
        return false;
      }

      if (
        packageItem.linkedSessionIds.length > 0 &&
        (!session || !packageItem.linkedSessionIds.includes(session.id))
      ) {
        return false;
      }

      if (
        availability.requiresDatedSession &&
        (!dateKey || dateKey < this.calendarDate.todayKey())
      ) {
        return false;
      }

      return (
        availability.allowedWeekdays == null ||
        (weekday !== null && availability.allowedWeekdays.includes(weekday))
      );
    });
  });

  readonly allPackagesSoldOut = computed(() => {
    const packages = this.availableTicketPackages();

    return packages.length > 0 && packages.every((item) => item.availableTickets <= 0);
  });

  // ==========================================
  // LIFECYCLE
  // ==========================================

  constructor() {
    // ========================================
    // LANGUAGE EFFECT
    // ========================================

    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (!this.initialized || version === this.handledLanguageVersion) {
          return;
        }

        this.handledLanguageVersion = version;

        this.handleLanguageChange();
      });
    });

    // ========================================
    // FAVORITES EFFECT
    // ========================================

    effect(() => {
      this.favoritesService.changeRevision();

      untracked(() => {
        if (!this.initialized || this.destroyed || !this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();
      });
    });
  }

  ngOnInit(): void {
    this.initialized = true;

    this.handledLanguageVersion = this.languageService.languageVersion();

    if (!this.pageEventIdIsValid) {
      this.isEventLoading.set(false);

      this.eventError.set('eventDetails.invalidLink');

      return;
    }

    this.pendingRestoration = this.getPreviousSelection();

    this.loadAllData();
  }

  ngOnDestroy(): void {
    this.saveCurrentSelection();

    this.destroyed = true;

    this.cancelAllRequests();
  }

  // ==========================================
  // SESSION VALIDATION
  // ==========================================

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ==========================================
  // LANGUAGE CHANGE
  // ==========================================

  private handleLanguageChange(): void {
    if (!this.pageEventIdIsValid || !this.isSameSession()) {
      return;
    }

    if (!this.pendingRestoration) {
      this.pendingRestoration = this.createSelectionSnapshot();
    }

    this.cancelAllRequests();

    this.sessionsLoaded = false;
    this.configurationLoaded = false;
    this.ticketPackagesLoaded.set(false);

    this.loadAllData();
  }

  private loadAllData(): void {
    if (this.destroyed || !this.isSameSession() || !this.pageEventIdIsValid) {
      return;
    }

    this.loadEvent(this.pageEventId);
    this.loadSessions(this.pageEventId);
    this.loadTicketPackages(this.pageEventId);
    this.loadBookingConfiguration(this.pageEventId);
  }

  // ==========================================
  // REQUEST MANAGEMENT
  // ==========================================

  private cancelRequest(type: RequestType): void {
    this.requestVersions[type]++;

    this.requests.get(type)?.unsubscribe();
    this.requests.delete(type);
  }

  private cancelAllRequests(): void {
    for (const type of ['event', 'sessions', 'packages', 'configuration'] as const) {
      this.cancelRequest(type);
    }
  }

  private runRequest<T>(
    type: RequestType,
    request: Observable<T>,
    onSuccess: (response: T) => void,
    onError: (error: unknown) => void,
  ): void {
    if (this.destroyed || !this.isSameSession()) {
      return;
    }

    this.cancelRequest(type);

    const requestVersion = this.requestVersions[type];

    const languageVersion = this.languageService.languageVersion();

    const isCurrent = (): boolean =>
      !this.destroyed &&
      this.isSameSession() &&
      requestVersion === this.requestVersions[type] &&
      languageVersion === this.languageService.languageVersion();

    const subscription = request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        if (isCurrent()) {
          onSuccess(response);
        }
      },

      error: (error: unknown) => {
        if (isCurrent()) {
          onError(error);
        }
      },
    });

    this.requests.set(type, subscription);
  }

  // ==========================================
  // SELECTION CACHE
  // ==========================================

  private createSelectionSnapshot(): EventDetailsSelectionState | null {
    if (!this.isSameSession() || this.pageUserId === null || !this.pageEventIdIsValid) {
      return null;
    }

    return {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,
      eventId: this.pageEventId,

      selectedDate: this.selectedDate(),
      selectedSessionId: this.selectedSessionId(),
      selectedPackageId: this.selectedPackageId(),
      quantity: this.quantity(),

      savedAt: Date.now(),
    };
  }

  private getPreviousSelection(): EventDetailsSelectionState | null {
    const cached = cachedEventDetailsSelection;

    if (!cached) {
      return null;
    }

    const valid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      cached.eventId === this.pageEventId &&
      Date.now() - cached.savedAt <= EVENT_DETAILS_CACHE_DURATION;

    if (!valid) {
      cachedEventDetailsSelection = null;
      return null;
    }

    return { ...cached };
  }

  private saveCurrentSelection(): void {
    if (!this.isSameSession() || !this.pageEventIdIsValid) {
      return;
    }

    if (this.pendingRestoration) {
      cachedEventDetailsSelection = {
        ...this.pendingRestoration,
        savedAt: Date.now(),
      };

      return;
    }

    if (!this.sessionsLoaded || !this.ticketPackagesLoaded() || !this.configurationLoaded) {
      return;
    }

    cachedEventDetailsSelection = this.createSelectionSnapshot();
  }

  // ==========================================
  // RESTORE SELECTION
  // ==========================================

  private restoreSelectionWhenReady(): void {
    if (
      this.destroyed ||
      !this.isSameSession() ||
      !this.isEventLanguageCurrent() ||
      !this.sessionsLoaded ||
      !this.ticketPackagesLoaded() ||
      !this.configurationLoaded
    ) {
      return;
    }

    const saved = this.pendingRestoration;

    if (!saved) {
      return;
    }

    this.pendingRestoration = null;

    // Reset selection before validating saved values.
    this.selectedDate.set(null);
    this.selectedSessionId.set(null);
    this.selectedPackageId.set(null);
    this.quantity.set(this.minimumQuantity());

    const configuration = this.bookingConfiguration();

    if (!configuration || !saved.selectedDate) {
      return;
    }

    const dateKey = saved.selectedDate;

    const dateExists = this.availableDates().some((day) => day.dateKey === dateKey);

    if (!dateExists || this.isDateUnavailable(dateKey)) {
      return;
    }

    this.selectedDate.set(dateKey);

    const validSessions = this.sessions().filter(
      (session) =>
        this.getSessionDateKey(session) === dateKey && !this.isSessionUnavailable(session),
    );

    const previousSession = validSessions.find((session) => session.id === saved.selectedSessionId);

    if (configuration.requiresTimeSlot) {
      if (!previousSession) {
        return;
      }

      this.selectedSessionId.set(previousSession.id);
    } else {
      this.selectedSessionId.set(previousSession?.id ?? validSessions[0]?.id ?? null);
    }

    if (saved.selectedPackageId !== null) {
      const previousPackage = this.availableTicketPackages().find(
        (item) => item.id === saved.selectedPackageId && item.availableTickets > 0,
      );

      if (previousPackage) {
        this.selectedPackageId.set(previousPackage.id);
      }
    }

    const minimum = this.minimumQuantity();
    const maximum = this.maximumQuantity();

    if (!Number.isFinite(saved.quantity) || maximum < minimum) {
      this.quantity.set(minimum);
      return;
    }

    this.quantity.set(Math.max(minimum, Math.min(Math.floor(saved.quantity), maximum)));

    this.saveCurrentSelection();
  }

  // ==========================================
  // DATE HELPERS
  // ==========================================

  private getSessionDateKey(session: EventSessionResponse): string | null {
    return this.sessionDates().get(session.id)?.dateKey ?? null;
  }

  private getSessionTimestamp(session: EventSessionResponse): number {
    return this.sessionDates().get(session.id)?.timestamp ?? Number.POSITIVE_INFINITY;
  }

  isDateUnavailable(dateKey: string): boolean {
    const sessionsForDate = this.sessions().filter(
      (session) => this.getSessionDateKey(session) === dateKey,
    );

    return sessionsForDate.every((session) => this.isSessionUnavailable(session));
  }

  // ==========================================
  // DATE SELECTION
  // ==========================================

  selectDate(dateKey: string): void {
    if (
      !this.bookingConfiguration() ||
      this.isBookingDataLoading() ||
      this.bookingDataError() ||
      this.isDateUnavailable(dateKey)
    ) {
      return;
    }

    if (this.selectedDate() === dateKey) {
      this.selectedDate.set(null);
      this.selectedSessionId.set(null);
      this.resetPackageSelection();

      return;
    }

    this.selectedDate.set(dateKey);

    if (this.bookingConfiguration()?.requiresTimeSlot) {
      this.selectedSessionId.set(null);
    } else {
      const dateSession = this.sessions().find(
        (session) =>
          this.getSessionDateKey(session) === dateKey && !this.isSessionUnavailable(session),
      );

      this.selectedSessionId.set(dateSession?.id ?? null);
    }

    this.resetPackageSelection();
  }

  // ==========================================
  // SESSION AVAILABILITY
  // ==========================================

  isSessionUnavailable(session: EventSessionResponse): boolean {
    if (
      session.status.toLowerCase() !== 'active' ||
      session.availableTickets <= 0 ||
      !this.sessionDates().has(session.id)
    ) {
      return true;
    }

    if (!this.bookingConfiguration()?.requiresTimeSlot) {
      const dateKey = this.getSessionDateKey(session);
      return !dateKey || dateKey < this.calendarDate.todayKey();
    }

    return this.getSessionTimestamp(session) <= Date.now();
  }

  // ==========================================
  // SESSION SELECTION
  // ==========================================

  selectSession(sessionId: number): void {
    const session = this.sessions().find((item) => item.id === sessionId);

    if (
      this.isBookingDataLoading() ||
      this.bookingDataError() ||
      !session ||
      this.isSessionUnavailable(session) ||
      this.getSessionDateKey(session) !== this.selectedDate()
    ) {
      return;
    }

    if (this.selectedSessionId() === sessionId) {
      this.selectedSessionId.set(null);
      this.resetPackageSelection();

      return;
    }

    this.selectedSessionId.set(sessionId);

    this.resetPackageSelection();
  }

  // ==========================================
  // PACKAGE SELECTION
  // ==========================================

  selectPackage(packageId: number): void {
    if (this.isBookingDataLoading() || this.bookingDataError() || !this.timeStepComplete()) {
      return;
    }

    const packageItem = this.availableTicketPackages().find((item) => item.id === packageId);

    if (!packageItem || packageItem.availableTickets <= 0) {
      return;
    }

    if (this.selectedPackageId() === packageId) {
      this.resetPackageSelection();

      return;
    }

    this.selectedPackageId.set(packageId);
    this.quantity.set(this.minimumQuantity());
  }

  private resetPackageSelection(): void {
    this.selectedPackageId.set(null);
    this.quantity.set(this.minimumQuantity());
  }

  // ==========================================
  // QUANTITY CONTROLS
  // ==========================================

  increaseQuantity(): void {
    if (this.isBookingDataLoading() || this.quantity() >= this.maximumQuantity()) {
      return;
    }

    this.quantity.update((value) => value + 1);
  }

  decreaseQuantity(): void {
    if (this.isBookingDataLoading() || this.quantity() <= this.minimumQuantity()) {
      return;
    }

    this.quantity.update((value) => value - 1);
  }

  // ==========================================
  // ADD TO BASKET
  // ==========================================

  addToBasket(): void {
    const event = this.event();
    const session = this.selectedSession();

    if (
      !event ||
      !this.isSameSession() ||
      !this.summaryVisible() ||
      this.isAddingToBasket() ||
      (session && this.isSessionUnavailable(session))
    ) {
      return;
    }

    const sessionId = this.selectedSessionId();

    const packageItem = this.selectedPackage();
    const ticketPackageId = packageItem?.id ?? null;
    const confirmationCategory = packageItem?.availability?.confirmationCategory ?? null;

    if (confirmationCategory && packageItem) {
      const category =
        packageItem.name.trim() === confirmationCategory
          ? this.getPackageName(packageItem)
          : confirmationCategory;

      if (
        !window.confirm(
          this.translation.t('eventDetails.confirmVisitorCategory', {
            package: this.getPackageName(packageItem),
            category,
            count: this.localeFormat.formatNumber(this.quantity()),
          }),
        )
      ) {
        return;
      }
    }

    this.isAddingToBasket.set(true);

    // Mutations are not cancelled on language changes.
    this.basketService
      .addItem(event.id, sessionId, ticketPackageId, this.quantity(), confirmationCategory)
      .subscribe({
        next: () => {
          if (this.destroyed || !this.isSameSession()) {
            return;
          }

          this.isAddingToBasket.set(false);

          this.feedback.success(
            this.translation.t('eventDetails.basketAdded'),
            this.translation.t('nav.basket'),
          );
        },

        error: (error) => {
          if (this.destroyed || !this.isSameSession()) {
            return;
          }

          console.error('Add to basket error:', error);

          this.isAddingToBasket.set(false);

          this.feedback.error(
            this.translation.t('eventDetails.basketError'),
            this.translation.t('nav.basket'),
          );
        },
      });
  }

  // ==========================================
  // LOCALIZED DISPLAY HELPERS
  // ==========================================

  private displayText(localized?: string | null, original?: string | null): string {
    return localized?.trim() || original?.trim() || '';
  }

  private getLookupName(lookup?: EventLookup | null): string {
    return this.displayText(lookup?.displayName, lookup?.name);
  }

  getPackageName(packageItem: EventTicketPackageResponse): string {
    return this.displayText(packageItem.displayName, packageItem.name);
  }

  getPackageDescription(packageItem: EventTicketPackageResponse): string {
    return this.displayText(packageItem.displayDescription, packageItem.description);
  }

  private parseDetails(...sources: (string | null | undefined)[]): Record<string, unknown> {
    for (const source of sources) {
      if (!source) {
        continue;
      }

      try {
        const parsed: unknown = JSON.parse(source);

        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        // Try the next available source.
      }
    }

    return {};
  }

  private readNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  // ==========================================
  // PACKAGE DETAILS
  // ==========================================

  getPackageDetails(packageItem: EventTicketPackageResponse): PackageExtraDetails {
    // Operational values always come from original JSON.
    const details = this.parseDetails(packageItem.detailsJson);

    return {
      durationMinutes: this.readNumber(details['duration_minutes']),

      peopleIncluded: this.readNumber(details['people_included']),

      credits: this.readNumber(details['credits']),

      isRechargeable:
        typeof details['is_rechargeable'] === 'boolean' ? details['is_rechargeable'] : null,
    };
  }

  // ==========================================
  // LOCALIZED FORMATTING
  // ==========================================

  formatDuration(minutes: number): string {
    const totalMinutes = Math.max(0, Math.round(minutes));

    if (totalMinutes < 60) {
      return this.translation.t('eventDetails.duration.minutes', {
        count: this.localeFormat.formatNumber(totalMinutes),
      });
    }

    const hours = Math.floor(totalMinutes / 60);

    const remainingMinutes = totalMinutes % 60;

    if (remainingMinutes === 0) {
      return this.translation.t('eventDetails.duration.hours', {
        count: this.localeFormat.formatNumber(hours),
      });
    }

    return this.translation.t('eventDetails.duration.combined', {
      hours: this.localeFormat.formatNumber(hours),

      minutes: this.localeFormat.formatNumber(remainingMinutes),
    });
  }

  formatSessionTime(value: string | null): string {
    const parsed = this.calendarDate.parse(value);

    return parsed
      ? this.localeFormat.formatTime(parsed.timestamp)
      : this.translation.t('common.notAvailable');
  }

  formatPrice(price: number): string {
    const currency = this.event()?.currency ?? 'EGP';

    return this.localeFormat.formatCurrency(price, currency);
  }

  private getOpeningHourLabel(key: string): string {
    const normalized = key.trim().toLowerCase();

    const translationKey = Object.prototype.hasOwnProperty.call(OPENING_HOUR_KEYS, normalized)
      ? OPENING_HOUR_KEYS[normalized]
      : undefined;

    if (translationKey) {
      return this.translation.t(translationKey);
    }

    // Preserve unknown source labels.
    return key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  // ==========================================
  // FAVORITES
  // ==========================================

  toggleFavorite(): void {
    if (
      this.destroyed ||
      !this.isSameSession() ||
      !this.isEventLanguageCurrent() ||
      this.isUpdatingFavorite()
    ) {
      return;
    }

    this.reconcileFavoriteState();

    const event = this.event();

    if (!event) {
      return;
    }

    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        if (this.destroyed || !this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();

        const title = this.translation.t('nav.favorites');

        if (wasFavorite) {
          this.feedback.remove(this.translation.t('favorites.removed'), title);
        } else {
          this.feedback.success(this.translation.t('favorites.added'), title);
        }
      },

      error: (error) => {
        if (this.destroyed || !this.isSameSession()) {
          return;
        }

        console.error('Failed to update favorite:', error);

        this.feedback.error(
          this.translation.t(wasFavorite ? 'favorites.removeError' : 'favorites.addError'),
          this.translation.t('nav.favorites'),
        );
      },
    });
  }

  // ========================================
  // REACTIVE FAVORITE SYNCHRONIZATION
  // ========================================

  private reconcileFavoriteState(): void {
    if (this.destroyed || !this.isSameSession()) {
      return;
    }

    const currentEvent = this.event();

    if (!currentEvent) {
      return;
    }

    const [updatedEvent] = this.favoritesService.reconcileEvents(
      [currentEvent],
      this.favoriteRevision,
    );

    this.event.set(updatedEvent ?? currentEvent);

    this.favoriteRevision = this.favoritesService.getMutationRevision();
  }

  // ==========================================
  // REVIEWS
  // ==========================================

  onReviewsChanged(): void {
    const eventId = this.event()?.id;

    if (!eventId || !this.isSameSession()) {
      return;
    }

    this.loadEvent(eventId);
  }

  // ==========================================
  // RETRY
  // ==========================================

  retryLoadEvent(): void {
    if (this.isEventLoading() || !this.pageEventIdIsValid) {
      return;
    }

    this.loadEvent(this.pageEventId);
  }

  retryBookingData(): void {
    if (!this.pageEventIdIsValid || this.isBookingDataLoading()) {
      return;
    }

    if (this.sessionsError()) {
      this.loadSessions(this.pageEventId);
    }

    if (this.packagesError()) {
      this.loadTicketPackages(this.pageEventId);
    }

    if (this.configurationError()) {
      this.loadBookingConfiguration(this.pageEventId);
    }
  }

  // ==========================================
  // LOAD EVENT DETAILS
  // ==========================================

  private loadEvent(eventId: number): void {
    const languageVersion = this.languageService.languageVersion();

    const favoriteRevision = this.favoritesService.getMutationRevision();

    // Preserve existing current-language content
    // during a background refresh.

    this.isEventLoading.set(this.event() === null || !this.isEventLanguageCurrent());

    this.eventError.set(null);

    this.runRequest(
      'event',

      this.eventsService.getEventById(eventId),

      (response) => {
        // Apply any confirmed favorite mutation
        // that occurred after this request started.

        const [reconciledEvent] = this.favoritesService.reconcileEvents(
          [response],
          favoriteRevision,
        );

        const currentEvent = reconciledEvent ?? response;

        this.event.set(currentEvent);

        this.favoriteRevision = this.favoritesService.getMutationRevision();

        this.eventLanguageVersion.set(languageVersion);

        this.isEventLoading.set(false);

        this.favoritesService.setFavoriteState(currentEvent.id, currentEvent.isFavorite);

        this.restoreSelectionWhenReady();

        // Track the event view only once.

        if (!this.hasTrackedView) {
          this.hasTrackedView = true;

          this.eventsService.trackView(response.id).subscribe({
            error: (error) => {
              console.error('Event view tracking error:', error);
            },
          });
        }
      },

      (error) => {
        console.error('Event details error:', error);

        this.isEventLoading.set(false);

        if (this.event() !== null && this.isEventLanguageCurrent()) {
          this.feedback.error(
            this.translation.t('eventDetails.refreshError'),
            this.translation.t('nav.events'),
          );

          return;
        }

        const status = (error as { status?: number } | null)?.status;

        this.eventError.set(status === 404 ? 'eventDetails.notFound' : 'eventDetails.loadError');
      },
    );
  }
  // ==========================================
  // LOAD EVENT SESSIONS
  // ==========================================

  private loadSessions(eventId: number): void {
    this.sessionsLoaded = false;

    this.isSessionsLoading.set(true);
    this.sessionsError.set(null);

    this.runRequest(
      'sessions',
      this.eventsService.getEventSessions(eventId),

      (response) => {
        this.sessions.set(response);

        this.sessionsLoaded = true;

        this.isSessionsLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      (error) => {
        console.error('Event sessions error:', error);

        this.isSessionsLoading.set(false);

        this.sessionsError.set('eventDetails.sessionsError');
      },
    );
  }

  // ==========================================
  // LOAD TICKET PACKAGES
  // ==========================================

  private loadTicketPackages(eventId: number): void {
    this.ticketPackagesLoaded.set(false);

    this.isPackagesLoading.set(true);
    this.packagesError.set(null);

    this.runRequest(
      'packages',
      this.eventsService.getEventTicketPackages(eventId),

      (response) => {
        this.ticketPackages.set(response);

        this.ticketPackagesLoaded.set(true);
        this.isPackagesLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      (error) => {
        console.error('Event ticket packages error:', error);

        this.isPackagesLoading.set(false);

        this.packagesError.set('eventDetails.packagesError');
      },
    );
  }

  // ==========================================
  // LOAD BOOKING CONFIGURATION
  // ==========================================

  private loadBookingConfiguration(eventId: number): void {
    this.configurationLoaded = false;

    this.isConfigurationLoading.set(true);
    this.configurationError.set(null);

    this.runRequest(
      'configuration',
      this.eventsService.getBookingConfiguration(eventId),

      (response) => {
        this.bookingConfiguration.set(response);

        if (!this.pendingRestoration) {
          this.quantity.set(this.minimumQuantity());
        }

        this.configurationLoaded = true;

        this.isConfigurationLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      (error) => {
        console.error('Booking configuration error:', error);

        this.isConfigurationLoading.set(false);

        this.configurationError.set('eventDetails.configurationError');
      },
    );
  }
}
