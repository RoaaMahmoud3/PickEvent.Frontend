import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideHeart } from '@lucide/angular';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import {
  EventBookingConfigurationResponse,
  EventResponse,
  EventSessionResponse,
  EventTicketPackageResponse,
} from '../../models/event.model';

import { EventsService } from '../../services/events.service';
import { BasketService } from '../../../basket/services/basket.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';
import { ReviewsSectionComponent } from '../../../reviews/pages/reviews-section/reviews-section.component';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

// ==========================================
// INTERFACES
// ==========================================

interface AvailableDate {
  date: Date;
  dateKey: string;
}

interface OpeningHour {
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

// ==========================================
// SELECTION CACHE
// ==========================================

let cachedEventDetailsSelection: EventDetailsSelectionState | null = null;

const EVENT_DETAILS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-event-details-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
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
  private readonly basketService = inject(BasketService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);

  // ==========================================
  // SESSION AND PAGE STATE
  // ==========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private readonly pageEventId = Number(this.route.snapshot.paramMap.get('id'));

  get pageEventIdIsValid(): boolean {
    return Number.isSafeInteger(this.pageEventId) && this.pageEventId > 0;
  }

  private pendingRestoration: EventDetailsSelectionState | null = null;

  private sessionsLoaded = false;
  private configurationLoaded = false;
  private destroyed = false;
  private hasTrackedView = false;

  // ==========================================
  // IMAGE HELPERS
  // ==========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ==========================================
  // EVENT DATA
  // ==========================================

  event = signal<EventResponse | null>(null);

  sessions = signal<EventSessionResponse[]>([]);

  ticketPackages = signal<EventTicketPackageResponse[]>([]);

  bookingConfiguration = signal<EventBookingConfigurationResponse | null>(null);

  readonly isEventLoading = signal(true);
  readonly eventError = signal<string | null>(null);

  // ==========================================
  // BOOKING DATA STATE
  // ==========================================

  readonly isSessionsLoading = signal(true);
  readonly isPackagesLoading = signal(true);
  readonly isConfigurationLoading = signal(true);

  readonly sessionsError = signal<string | null>(null);
  readonly packagesError = signal<string | null>(null);
  readonly configurationError = signal<string | null>(null);

  readonly isBookingDataLoading = computed(
    () => this.isSessionsLoading() || this.isPackagesLoading() || this.isConfigurationLoading(),
  );

  readonly bookingDataError = computed(
    () => this.sessionsError() || this.packagesError() || this.configurationError(),
  );

  // ==========================================
  // BOOKING SELECTION
  // ==========================================

  selectedDate = signal<string | null>(null);
  selectedSessionId = signal<number | null>(null);
  selectedPackageId = signal<number | null>(null);

  quantity = signal(1);

  isAddingToBasket = signal(false);
  isUpdatingFavorite = signal(false);

  ticketPackagesLoaded = signal(false);

  // ==========================================
  // PRICING CONFIGURATION
  // ==========================================

  pricingType = computed(
    () => this.bookingConfiguration()?.pricingType?.replaceAll('_', '').toLowerCase() ?? '',
  );

  isPerPerson = computed(() => {
    return ['perperson', 'perpersonpergame'].includes(this.pricingType());
  });

  isPerSession = computed(() => this.pricingType() === 'persession');

  minimumQuantity = computed(() => {
    if (!this.isPerPerson()) {
      return 1;
    }

    return this.bookingConfiguration()?.minPeople ?? 1;
  });

  // ==========================================
  // AVAILABLE DATES
  // ==========================================

  availableDates = computed<AvailableDate[]>(() => {
    const cairoDateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());

    const year = cairoDateParts.find((part) => part.type === 'year')!.value;

    const month = cairoDateParts.find((part) => part.type === 'month')!.value;

    const day = cairoDateParts.find((part) => part.type === 'day')!.value;

    const startKey = `${year}-${month}-${day}`;

    const endDate = new Date(Number(year), Number(month) - 1, Number(day));

    endDate.setMonth(endDate.getMonth() + 1);

    const endKey =
      `${endDate.getFullYear()}-` +
      `${String(endDate.getMonth() + 1).padStart(2, '0')}-` +
      `${String(endDate.getDate()).padStart(2, '0')}`;

    const uniqueDates = new Map<string, Date>();

    for (const session of this.sessions()) {
      const dateKey = session.startDateTime.slice(0, 10);

      if (dateKey < startKey || dateKey > endKey) {
        continue;
      }

      if (!uniqueDates.has(dateKey)) {
        uniqueDates.set(dateKey, new Date(`${dateKey}T00:00:00`));
      }
    }

    return Array.from(uniqueDates.entries())
      .sort(([firstDate], [secondDate]) => firstDate.localeCompare(secondDate))
      .map(([dateKey, date]) => ({
        dateKey,
        date,
      }));
  });

  // ==========================================
  // DATE SESSIONS
  // ==========================================

  selectedDateSessions = computed(() => {
    const selectedDate = this.selectedDate();

    if (!selectedDate) {
      return [];
    }

    return this.sessions()
      .filter((session) => session.startDateTime.slice(0, 10) === selectedDate)
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime));
  });

  selectedSession = computed(() => {
    const sessionId = this.selectedSessionId();

    if (!sessionId) {
      return null;
    }

    return this.sessions().find((session) => session.id === sessionId) ?? null;
  });

  // ==========================================
  // SELECTED PACKAGE
  // ==========================================

  selectedPackage = computed(() => {
    const packageId = this.selectedPackageId();

    if (!packageId) {
      return null;
    }

    return this.ticketPackages().find((packageItem) => packageItem.id === packageId) ?? null;
  });

  // ==========================================
  // AVAILABLE QUANTITY
  // ==========================================

  availableQuantity = computed(() => {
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

  maximumQuantity = computed<number>(() => {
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

  availabilityBelowMinimum = computed(() => {
    return this.isPerPerson() && this.availableQuantity() < this.minimumQuantity();
  });

  // ==========================================
  // BOOKING STEPS
  // ==========================================

  dateStepComplete = computed(() => {
    return this.selectedDate() !== null;
  });

  timeStepComplete = computed(() => {
    if (!this.bookingConfiguration()?.requiresTimeSlot) {
      return this.dateStepComplete();
    }

    return this.selectedSessionId() !== null;
  });

  packageStepVisible = computed(() => {
    return this.timeStepComplete() && this.availableTicketPackages().length > 0;
  });

  packageStepComplete = computed(() => {
    if (!this.ticketPackagesLoaded()) {
      return false;
    }

    if (this.availableTicketPackages().length === 0) {
      return this.timeStepComplete();
    }

    const selectedPackage = this.selectedPackage();

    return selectedPackage !== null && selectedPackage.availableTickets > 0;
  });

  quantityStepVisible = computed(() => {
    return this.packageStepComplete();
  });

  summaryVisible = computed(() => {
    return (
      this.quantityStepVisible() &&
      !this.availabilityBelowMinimum() &&
      this.quantity() >= this.minimumQuantity() &&
      this.quantity() <= this.maximumQuantity()
    );
  });

  // ==========================================
  // PRICE CALCULATION
  // ==========================================

  selectedUnitPrice = computed(() => {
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

  selectedTotalPrice = computed(() => {
    return this.selectedUnitPrice() * this.quantity();
  });

  // ==========================================
  // EVENT DURATION
  // ==========================================

  eventDuration = computed<string | null>(() => {
    const configuredDuration = this.bookingConfiguration()?.durationMinutes;

    if (configuredDuration) {
      return this.formatDuration(configuredDuration);
    }

    const timedSession = this.sessions().find((session) => session.endDateTime !== null);

    if (!timedSession?.endDateTime) {
      return null;
    }

    const start = new Date(timedSession.startDateTime);

    const end = new Date(timedSession.endDateTime);

    const durationMinutes = (end.getTime() - start.getTime()) / 60000;

    if (durationMinutes <= 0) {
      return null;
    }

    return this.formatDuration(durationMinutes);
  });

  // ==========================================
  // OPENING HOURS
  // ==========================================

  openingHours = computed<OpeningHour[]>(() => {
    const json = this.bookingConfiguration()?.openingHoursJson;

    if (!json) {
      return [];
    }

    try {
      const parsed = JSON.parse(json);

      if (typeof parsed === 'string') {
        return [
          {
            label: 'Hours',
            value: parsed,
          },
        ];
      }

      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return [];
      }

      return Object.entries(parsed).map(([key, value]) => ({
        label: key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        value: String(value),
      }));
    } catch {
      return [
        {
          label: 'Hours',
          value: json,
        },
      ];
    }
  });

  // ==========================================
  // DATE AVAILABILITY
  // ==========================================

  isDateUnavailable(dateKey: string): boolean {
    const sessionsForDate = this.sessions().filter(
      (session) => session.startDateTime.slice(0, 10) === dateKey,
    );

    return sessionsForDate.every((session) => this.isSessionUnavailable(session));
  }

  // ==========================================
  // BOOKING EXTRA DETAILS
  // ==========================================

  bookingExtraDetails = computed(() => {
    const json = this.bookingConfiguration()?.detailsJson;

    if (!json) {
      return {
        activityType: null,
        includes: null,
      };
    }

    try {
      const details = JSON.parse(json);

      return {
        activityType: details.activity_type ?? null,
        includes: details.includes ?? null,
      };
    } catch {
      return {
        activityType: null,
        includes: null,
      };
    }
  });

  // ==========================================
  // LIFECYCLE
  // ==========================================

  ngOnInit(): void {
    const eventId = this.pageEventId;

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      this.isEventLoading.set(false);
      this.eventError.set('This event link is invalid.');
      return;
    }

    this.pendingRestoration = this.getPreviousSelection();

    this.loadEvent(eventId);
    this.loadSessions(eventId);
    this.loadTicketPackages(eventId);
    this.loadBookingConfiguration(eventId);
  }

  ngOnDestroy(): void {
    this.saveCurrentSelection();
    this.destroyed = true;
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
  // RESTORE SAVED SELECTION
  // ==========================================

  private getPreviousSelection(): EventDetailsSelectionState | null {
    const cached = cachedEventDetailsSelection;

    if (!cached) {
      return null;
    }

    const expired = Date.now() - cached.savedAt > EVENT_DETAILS_CACHE_DURATION;

    const valid =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion &&
      cached.eventId === this.pageEventId &&
      !expired;

    if (!valid) {
      cachedEventDetailsSelection = null;
      return null;
    }

    return { ...cached };
  }

  // ==========================================
  // SAVE CURRENT SELECTION
  // ==========================================

  private saveCurrentSelection(): void {
    if (
      !this.isSameSession() ||
      this.pageUserId === null ||
      !Number.isInteger(this.pageEventId) ||
      this.pageEventId <= 0
    ) {
      return;
    }

    if (!this.sessionsLoaded || !this.ticketPackagesLoaded() || !this.configurationLoaded) {
      return;
    }

    cachedEventDetailsSelection = {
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

  // ==========================================
  // APPLY SAVED SELECTION
  // ==========================================

  private restoreSelectionWhenReady(): void {
    if (
      this.destroyed ||
      !this.pendingRestoration ||
      !this.isSameSession() ||
      !this.sessionsLoaded ||
      !this.ticketPackagesLoaded() ||
      !this.configurationLoaded
    ) {
      return;
    }

    const saved = this.pendingRestoration;

    this.pendingRestoration = null;

    const configuration = this.bookingConfiguration();

    if (!configuration) {
      return;
    }

    const dateKey = saved.selectedDate;

    if (!dateKey) {
      return;
    }

    const dateExists = this.availableDates().some((day) => day.dateKey === dateKey);

    if (!dateExists || this.isDateUnavailable(dateKey)) {
      return;
    }

    this.selectedDate.set(dateKey);

    const validSessions = this.sessions().filter(
      (session) =>
        session.startDateTime.slice(0, 10) === dateKey && !this.isSessionUnavailable(session),
    );

    if (configuration.requiresTimeSlot) {
      const previousSession = validSessions.find(
        (session) => session.id === saved.selectedSessionId,
      );

      if (!previousSession) {
        return;
      }

      this.selectedSessionId.set(previousSession.id);
    } else {
      const previousSession = validSessions.find(
        (session) => session.id === saved.selectedSessionId,
      );

      const dateSession = previousSession ?? validSessions[0];

      this.selectedSessionId.set(dateSession?.id ?? null);
    }

    if (saved.selectedPackageId !== null) {
      const previousPackage = this.availableTicketPackages().find(
        (packageItem) =>
          packageItem.id === saved.selectedPackageId && packageItem.availableTickets > 0,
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
  }

  // ==========================================
  // DATE SELECTION
  // ==========================================

  selectDate(dateKey: string): void {
    if (!this.bookingConfiguration()) {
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
          session.startDateTime.slice(0, 10) === dateKey && !this.isSessionUnavailable(session),
      );

      this.selectedSessionId.set(dateSession?.id ?? null);
    }

    this.resetPackageSelection();
  }

  // ==========================================
  // SESSION AVAILABILITY
  // ==========================================

  isSessionUnavailable(session: EventSessionResponse): boolean {
    if (session.status.toLowerCase() !== 'active' || session.availableTickets <= 0) {
      return true;
    }

    if (!this.bookingConfiguration()?.requiresTimeSlot) {
      return false;
    }

    const cairoNow = new Date(
      new Date().toLocaleString('en-US', {
        timeZone: 'Africa/Cairo',
      }),
    );

    return new Date(session.startDateTime) <= cairoNow;
  }

  // ==========================================
  // SESSION SELECTION
  // ==========================================

  selectSession(sessionId: number): void {
    const session = this.sessions().find((item) => item.id === sessionId);

    if (!session || this.isSessionUnavailable(session)) {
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
    if (this.selectedPackageId() === packageId) {
      this.resetPackageSelection();
      return;
    }

    this.selectedPackageId.set(packageId);
    this.quantity.set(this.minimumQuantity());
  }

  // ==========================================
  // PACKAGE AVAILABILITY
  // ==========================================

  allPackagesSoldOut = computed(() => {
    const packages = this.availableTicketPackages();

    return (
      packages.length > 0 && packages.every((packageItem) => packageItem.availableTickets <= 0)
    );
  });

  availableTicketPackages = computed(() => {
    const sessionId = this.selectedSessionId();

    return this.ticketPackages().filter((packageItem) => {
      if (packageItem.linkedSessionIds.length === 0) {
        return true;
      }

      if (!sessionId) {
        return false;
      }

      return packageItem.linkedSessionIds.includes(sessionId);
    });
  });

  // ==========================================
  // QUANTITY CONTROLS
  // ==========================================

  increaseQuantity(): void {
    if (this.quantity() >= this.maximumQuantity()) {
      return;
    }

    this.quantity.update((value) => value + 1);
  }

  decreaseQuantity(): void {
    if (this.quantity() <= this.minimumQuantity()) {
      return;
    }

    this.quantity.update((value) => value - 1);
  }

  // ==========================================
  // ADD TO BASKET
  // ==========================================

  addToBasket(): void {
    const event = this.event();

    if (!event || !this.summaryVisible() || this.isAddingToBasket()) {
      return;
    }

    const sessionId = this.selectedSessionId();

    const ticketPackageId =
      this.availableTicketPackages().length > 0 ? this.selectedPackageId() : null;

    this.isAddingToBasket.set(true);

    this.basketService.addItem(event.id, sessionId, ticketPackageId, this.quantity()).subscribe({
      next: () => {
        this.isAddingToBasket.set(false);

        this.feedback.success('Event added to your basket', 'Basket');
      },

      error: (error) => {
        console.error('Add to basket error:', error);

        this.isAddingToBasket.set(false);

        this.feedback.error('Could not add this event to your basket. Please try again.', 'Basket');
      },
    });
  }

  // ==========================================
  // PACKAGE DETAILS
  // ==========================================

  getPackageDetails(packageItem: EventTicketPackageResponse): PackageExtraDetails {
    if (!packageItem.detailsJson) {
      return {
        durationMinutes: null,
        peopleIncluded: null,
        credits: null,
        isRechargeable: null,
      };
    }

    try {
      const details = JSON.parse(packageItem.detailsJson);

      return {
        durationMinutes: details.duration_minutes ?? null,

        peopleIncluded: details.people_included ?? null,

        credits: details.credits ?? null,

        isRechargeable: details.is_rechargeable ?? null,
      };
    } catch {
      return {
        durationMinutes: null,
        peopleIncluded: null,
        credits: null,
        isRechargeable: null,
      };
    }
  }

  // ==========================================
  // DURATION FORMATTING
  // ==========================================

  formatDuration(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} minutes`;
    }

    const hours = Math.floor(minutes / 60);

    const remainingMinutes = minutes % 60;

    if (remainingMinutes === 0) {
      return hours === 1 ? '1 hour' : `${hours} hours`;
    }

    return `${hours}h ${remainingMinutes}m`;
  }

  // ==========================================
  // FAVORITES
  // ==========================================

  toggleFavorite(): void {
    const event = this.event();

    if (!event || this.isUpdatingFavorite()) {
      return;
    }

    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.isUpdatingFavorite.set(true);

    request.subscribe({
      next: () => {
        this.event.update((currentEvent) =>
          currentEvent
            ? {
                ...currentEvent,
                isFavorite: !currentEvent.isFavorite,
              }
            : null,
        );

        this.isUpdatingFavorite.set(false);

        if (wasFavorite) {
          this.feedback.remove('Event removed from your favorites', 'Favorites');
        } else {
          this.feedback.success('Event added to your favorites', 'Favorites');
        }
      },

      error: (error) => {
        console.error('Failed to update favorite', error);

        this.isUpdatingFavorite.set(false);

        this.feedback.error(
          wasFavorite
            ? 'Could not remove this event from your favorites.'
            : 'Could not add this event to your favorites.',
          'Favorites',
        );
      },
    });
  }

  // ==========================================
  // REVIEWS
  // ==========================================

  onReviewsChanged(): void {
    const eventId = this.event()?.id;

    if (!eventId) {
      return;
    }

    this.loadEvent(eventId);
  }

  // ==========================================
  // RESET PACKAGE SELECTION
  // ==========================================

  private resetPackageSelection(): void {
    this.selectedPackageId.set(null);
    this.quantity.set(this.minimumQuantity());
  }

  // ==========================================
  // RETRY
  // ==========================================

  retryLoadEvent(): void {
    if (this.isEventLoading() || this.pageEventId <= 0) {
      return;
    }

    this.loadEvent(this.pageEventId);
  }

  // ==========================================
  // LOAD EVENT DETAILS
  // ==========================================

  private loadEvent(eventId: number): void {
    // Keep existing details visible after a review update.
    this.isEventLoading.set(this.event() === null);
    this.eventError.set(null);

    this.eventsService.getEventById(eventId).subscribe({
      next: (response) => {
        if (this.destroyed) {
          return;
        }

        this.event.set(response);
        this.isEventLoading.set(false);

        this.favoritesService.setFavoriteState(response.id, response.isFavorite);

        if (!this.hasTrackedView) {
          this.hasTrackedView = true;

          this.eventsService.trackView(response.id).subscribe({
            error: (error) => {
              console.error('Event view tracking error:', error);
            },
          });
        }
      },

      error: (error) => {
        if (this.destroyed) {
          return;
        }

        console.error('Event details error:', error);

        this.isEventLoading.set(false);

        // Keep event details visible if a review refresh fails.
        if (this.event() !== null) {
          this.feedback.error('Could not refresh event details.', 'Event');
          return;
        }

        this.eventError.set(
          error?.status === 404
            ? 'This event could not be found.'
            : 'Could not load event details. Please try again.',
        );
      },
    });
  }
  // ==========================================
  // RETRY BOOKING DATA
  // ==========================================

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
  // LOAD EVENT SESSIONS
  // ==========================================

  private loadSessions(eventId: number): void {
    this.isSessionsLoading.set(true);
    this.sessionsError.set(null);

    this.eventsService.getEventSessions(eventId).subscribe({
      next: (response) => {
        if (this.destroyed) {
          return;
        }

        this.sessions.set(response);
        this.sessionsLoaded = true;
        this.isSessionsLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      error: (error) => {
        if (this.destroyed) {
          return;
        }

        console.error('Event sessions error:', error);

        this.isSessionsLoading.set(false);
        this.sessionsError.set('Could not load available sessions.');
      },
    });
  }
  // ==========================================
  // LOAD TICKET PACKAGES
  // ==========================================

  private loadTicketPackages(eventId: number): void {
    this.ticketPackagesLoaded.set(false);

    this.isPackagesLoading.set(true);
    this.packagesError.set(null);

    this.eventsService.getEventTicketPackages(eventId).subscribe({
      next: (response) => {
        if (this.destroyed) {
          return;
        }

        this.ticketPackages.set(response);
        this.ticketPackagesLoaded.set(true);
        this.isPackagesLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      error: (error) => {
        if (this.destroyed) {
          return;
        }

        console.error('Event ticket packages error:', error);

        this.isPackagesLoading.set(false);
        this.packagesError.set('Could not load ticket packages.');
      },
    });
  }

  // ==========================================
  // LOAD BOOKING CONFIGURATION
  // ==========================================

  private loadBookingConfiguration(eventId: number): void {
    this.isConfigurationLoading.set(true);
    this.configurationError.set(null);

    this.eventsService.getBookingConfiguration(eventId).subscribe({
      next: (response) => {
        if (this.destroyed) {
          return;
        }

        this.bookingConfiguration.set(response);

        const pricingType = response.pricingType?.replaceAll('_', '').toLowerCase() ?? '';

        const usesPeopleQuantity = ['perperson', 'perpersonpergame'].includes(pricingType);

        this.quantity.set(usesPeopleQuantity ? (response.minPeople ?? 1) : 1);

        this.configurationLoaded = true;
        this.isConfigurationLoading.set(false);

        this.restoreSelectionWhenReady();
      },

      error: (error) => {
        if (this.destroyed) {
          return;
        }

        console.error('Booking configuration error:', error);

        this.isConfigurationLoading.set(false);
        this.configurationError.set('Could not load booking configuration.');
      },
    });
  }
}
