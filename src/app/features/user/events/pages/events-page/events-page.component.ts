import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap } from '@angular/router';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { EventCardComponent } from '../../components/event-card/event-card.component';
import { EventResponse } from '../../models/event.model';

import { EventSort } from '../../../../../shared/models/event-query-params.model';
import { EventsService } from '../../services/events.service';

import { CategoryResponse } from '../../../categories/models/category.model';
import { CategoriesService } from '../../../categories/services/categories.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';

import { AuthService } from '../../../../auth/services/auth.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

interface EventsPageState {
  userId: number;
  sessionVersion: number;

  routeCategoryId: number | null;

  events: EventResponse[];
  categories: CategoryResponse[];

  categoriesLoaded: boolean;
  resultsCurrent: boolean;

  searchTerm: string;
  hasSearched: boolean;

  sort: EventSort;
  sortApplied: boolean;

  currentPage: number;
  requestedPage: number;
  totalPages: number;
  pageSize: number;

  selectedCategoryId: number | null;
  selectedCityId: number | null;
  selectedDate: string | null;
  maxPrice: number | null;
  freeOnly: boolean;

  savedAt: number;
}

// In-memory state only.
// No access tokens or refresh tokens are stored.
let cachedEventsPage: EventsPageState | null = null;

const EVENTS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [EventCardComponent, PaginationComponent],
  templateUrl: './events-page.component.html',
  styleUrl: './events-page.component.css',
})
export class EventsPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly eventsService = inject(EventsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private routeCategoryId: number | null = null;
  private routeInitialized = false;

  private eventsRequestId = 0;
  private categoriesLoaded = false;

  // Only true when the displayed events match
  // the currently selected filters and page.
  private resultsCurrent = false;

  // Stores the page requested even before
  // the API has returned its result.
  private requestedPage = 1;

  private searchTimeout?: ReturnType<typeof setTimeout>;

  private readonly updatingFavoriteIds = new Set<number>();

  readonly events = signal<EventResponse[]>([]);

  readonly searchTerm = signal('');
  readonly hasSearched = signal(false);

  readonly sort = signal<EventSort>('newest');
  readonly sortOpen = signal(false);
  readonly sortApplied = signal(false);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly pageSize = signal(20);

  readonly categories = signal<CategoryResponse[]>([]);
  readonly selectedCategoryId = signal<number | null>(null);
  readonly categoryOpen = signal(false);

  readonly cities = [
    { id: 2, name: 'Cairo' },
    { id: 1, name: 'Giza' },
  ];

  readonly selectedCityId = signal<number | null>(null);
  readonly cityOpen = signal(false);

  readonly selectedDate = signal<string | null>(null);
  readonly dateOpen = signal(false);

  readonly maxPrice = signal<number | null>(null);
  readonly priceOpen = signal(false);

  readonly freeOnly = signal(false);

  readonly sortLabels: Record<EventSort, string> = {
    newest: 'Newest',
    oldest: 'Oldest',
    titleAsc: 'Title A–Z',
    titleDesc: 'Title Z–A',
    priceAsc: 'Price Low–High',
    priceDesc: 'Price High–Low',
  };

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    // Handles both initial route parameters and
    // later parameter changes on the same component.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.handleRouteCategoryChange(this.parseCategoryId(params));
    });
  }

  ngOnDestroy(): void {
    // Save before cancelling pending operations.
    // An unfinished search is marked for reloading.
    this.saveCurrentState();

    this.cancelSearchTimeout();

    // Ignore responses belonging to this
    // destroyed page instance.
    this.eventsRequestId++;
  }

  // ========================================
  // SESSION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // ROUTE PARAMETERS
  // ========================================

  private parseCategoryId(params: ParamMap): number | null {
    const value = params.get('categoryId');

    if (value === null || value.trim() === '') {
      return null;
    }

    const categoryId = Number(value);

    return Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null;
  }

  private handleRouteCategoryChange(categoryId: number | null): void {
    if (!this.routeInitialized) {
      this.routeInitialized = true;
      this.routeCategoryId = categoryId;

      const restored = this.restorePreviousState();

      if (restored) {
        if (!this.categoriesLoaded) {
          this.loadCategories();
        }

        // A pending or failed request must be
        // retried with the restored filters.
        if (!this.resultsCurrent) {
          this.loadEvents(this.requestedPage);
        }

        return;
      }

      this.selectedCategoryId.set(categoryId);

      this.loadCategories();
      this.loadEvents(1);
      return;
    }

    // Other query parameter updates that do not
    // change categoryId should not reset the page.
    if (this.routeCategoryId === categoryId) {
      return;
    }

    this.cancelSearchTimeout();

    // A new category URL is a new filtering context.
    this.routeCategoryId = categoryId;
    this.selectedCategoryId.set(categoryId);
    this.categoryOpen.set(false);

    this.loadEvents(1);
  }

  // ========================================
  // CACHE
  // ========================================

  private restorePreviousState(): boolean {
    const cached = cachedEventsPage;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > EVENTS_CACHE_DURATION;

    const validSession =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion;

    if (!validSession || expired) {
      cachedEventsPage = null;
      return false;
    }

    // Do not restore a search that originated
    // from a different category URL.
    if (cached.routeCategoryId !== this.routeCategoryId) {
      return false;
    }

    this.events.set([...cached.events]);
    this.categories.set([...cached.categories]);

    this.categoriesLoaded = cached.categoriesLoaded;

    this.resultsCurrent = cached.resultsCurrent;

    this.searchTerm.set(cached.searchTerm);
    this.hasSearched.set(cached.hasSearched);

    this.sort.set(cached.sort);
    this.sortApplied.set(cached.sortApplied);

    this.currentPage.set(cached.currentPage);
    this.totalPages.set(cached.totalPages);
    this.pageSize.set(cached.pageSize);

    this.requestedPage = cached.requestedPage;

    this.selectedCategoryId.set(cached.selectedCategoryId);

    this.selectedCityId.set(cached.selectedCityId);

    this.selectedDate.set(cached.selectedDate);

    this.maxPrice.set(cached.maxPrice);
    this.freeOnly.set(cached.freeOnly);

    // All dropdowns are closed on restoration.
    this.sortOpen.set(false);
    this.categoryOpen.set(false);
    this.cityOpen.set(false);
    this.dateOpen.set(false);
    this.priceOpen.set(false);

    return true;
  }

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    cachedEventsPage = {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,

      routeCategoryId: this.routeCategoryId,

      events: [...this.events()],
      categories: [...this.categories()],

      categoriesLoaded: this.categoriesLoaded,

      // A pending search debounce also means
      // the displayed results may be outdated.
      resultsCurrent: this.resultsCurrent && this.searchTimeout === undefined,

      searchTerm: this.searchTerm(),
      hasSearched: this.hasSearched(),

      sort: this.sort(),
      sortApplied: this.sortApplied(),

      currentPage: this.currentPage(),
      requestedPage: this.requestedPage,
      totalPages: this.totalPages(),
      pageSize: this.pageSize(),

      selectedCategoryId: this.selectedCategoryId(),

      selectedCityId: this.selectedCityId(),

      selectedDate: this.selectedDate(),

      maxPrice: this.maxPrice(),
      freeOnly: this.freeOnly(),

      savedAt: Date.now(),
    };
  }

  private invalidateResults(): void {
    // Invalidate older in-flight requests.
    this.eventsRequestId++;

    this.resultsCurrent = false;

    // Prevent restoring stale content from
    // the previous completed request.
    cachedEventsPage = null;
  }

  private cancelSearchTimeout(): void {
    if (this.searchTimeout !== undefined) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = undefined;
    }
  }

  // ========================================
  // CATEGORIES API
  // ========================================

  loadCategories(): void {
    this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          this.categories.set(response);
          this.categoriesLoaded = true;

          this.saveCurrentState();
        },

        error: (error) => {
          if (!this.isSameSession()) {
            return;
          }

          console.error('Categories error:', error);
        },
      });
  }

  // ========================================
  // EVENTS API
  // ========================================

  loadEvents(pageNumber: number = 1): void {
    if (!this.isSameSession()) {
      return;
    }

    this.requestedPage = pageNumber;

    // Results remain uncacheable until the
    // latest matching request succeeds.
    this.invalidateResults();

    const requestId = this.eventsRequestId;

    this.eventsService
      .getEvents({
        search: this.searchTerm().trim() || undefined,

        categoryId: this.selectedCategoryId() ?? undefined,

        cityId: this.selectedCityId() ?? undefined,

        date: this.selectedDate() ?? undefined,

        maxPrice: this.maxPrice() ?? undefined,

        freeOnly: this.freeOnly() || undefined,

        sort: this.sort(),

        pageNumber,
        pageSize: this.pageSize(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.eventsRequestId || !this.isSameSession()) {
            return;
          }

          this.events.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(response.totalPages);

          this.requestedPage = response.currentPage;

          // Both populated and empty responses
          // are valid successful results.
          this.resultsCurrent = true;

          this.saveCurrentState();
        },

        error: (error) => {
          if (requestId !== this.eventsRequestId || !this.isSameSession()) {
            return;
          }

          console.error('Events error:', error);

          // Leave this request marked as pending
          // so returning to the page retries it.
          this.resultsCurrent = false;

          this.saveCurrentState();
        },
      });
  }

  // ========================================
  // SEARCH
  // ========================================

  onSearchInput(value: string): void {
    this.searchTerm.set(value);

    this.cancelSearchTimeout();

    // Important: invalidate results immediately,
    // before the 400ms debounce finishes.
    this.requestedPage = 1;
    this.invalidateResults();

    this.searchTimeout = setTimeout(() => {
      this.searchTimeout = undefined;

      this.hasSearched.set(true);
      this.loadEvents(1);
    }, 400);
  }

  searchEvents(): void {
    this.cancelSearchTimeout();

    this.hasSearched.set(true);
    this.loadEvents(1);
  }

  // ========================================
  // SORT
  // ========================================

  toggleSort(): void {
    this.sortOpen.update((value) => !value);
  }

  selectSort(sort: EventSort): void {
    this.cancelSearchTimeout();

    this.sort.set(sort);
    this.sortApplied.set(true);
    this.sortOpen.set(false);

    this.loadEvents(1);
  }

  clearSort(): void {
    this.cancelSearchTimeout();

    this.sort.set('newest');
    this.sortApplied.set(false);
    this.sortOpen.set(false);

    this.loadEvents(1);
  }

  // ========================================
  // CATEGORY
  // ========================================

  toggleCategory(): void {
    this.categoryOpen.update((value) => !value);
  }

  selectCategory(categoryId: number): void {
    this.cancelSearchTimeout();

    this.selectedCategoryId.set(categoryId);
    this.categoryOpen.set(false);

    this.loadEvents(1);
  }

  clearCategory(): void {
    this.cancelSearchTimeout();

    this.selectedCategoryId.set(null);
    this.categoryOpen.set(false);

    this.loadEvents(1);
  }

  selectedCategoryName(): string {
    return (
      this.categories().find((category) => category.id === this.selectedCategoryId())?.name ??
      'Category'
    );
  }

  // ========================================
  // CITY
  // ========================================

  toggleCity(): void {
    this.cityOpen.update((value) => !value);
  }

  selectCity(cityId: number): void {
    this.cancelSearchTimeout();

    this.selectedCityId.set(cityId);
    this.cityOpen.set(false);

    this.loadEvents(1);
  }

  clearCity(): void {
    this.cancelSearchTimeout();

    this.selectedCityId.set(null);
    this.cityOpen.set(false);

    this.loadEvents(1);
  }

  selectedCityName(): string {
    return this.cities.find((city) => city.id === this.selectedCityId())?.name ?? 'City';
  }

  // ========================================
  // DATE
  // ========================================

  toggleDate(): void {
    this.dateOpen.update((value) => !value);
  }

  selectDate(value: string): void {
    if (!value) {
      return;
    }

    this.cancelSearchTimeout();

    this.selectedDate.set(value);
    this.dateOpen.set(false);

    this.loadEvents(1);
  }

  clearDate(): void {
    this.cancelSearchTimeout();

    this.selectedDate.set(null);
    this.dateOpen.set(false);

    this.loadEvents(1);
  }

  // ========================================
  // PRICE
  // ========================================

  togglePrice(): void {
    this.priceOpen.update((value) => !value);
  }

  applyMaxPrice(value: string): void {
    const price = Number(value);

    if (value.trim() === '' || !Number.isFinite(price) || price < 0) {
      return;
    }

    this.cancelSearchTimeout();

    this.maxPrice.set(price);
    this.priceOpen.set(false);

    this.loadEvents(1);
  }

  clearPrice(): void {
    this.cancelSearchTimeout();

    this.maxPrice.set(null);
    this.priceOpen.set(false);

    this.loadEvents(1);
  }

  // ========================================
  // FREE ONLY
  // ========================================

  toggleFreeOnly(): void {
    this.cancelSearchTimeout();

    this.freeOnly.update((value) => !value);

    this.loadEvents(1);
  }

  // ========================================
  // PAGINATION
  // ========================================

  changePageSize(value: string): void {
    const size = Number(value);

    if (!Number.isInteger(size) || size <= 0) {
      return;
    }

    this.cancelSearchTimeout();

    this.pageSize.set(size);
    this.loadEvents(1);
  }

  onPageChange(pageNumber: number): void {
    if (pageNumber < 1 || pageNumber > this.totalPages() || pageNumber === this.currentPage()) {
      return;
    }

    this.cancelSearchTimeout();

    this.loadEvents(pageNumber);
  }

  // ========================================
  // FAVORITES
  // ========================================

  toggleFavorite(event: EventResponse): void {
    if (!this.isSameSession() || this.updatingFavoriteIds.has(event.id)) {
      return;
    }

    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.updatingFavoriteIds.add(event.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        if (!this.isSameSession()) {
          this.updatingFavoriteIds.delete(event.id);
          return;
        }

        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id
              ? {
                  ...item,
                  isFavorite: !wasFavorite,
                }
              : item,
          ),
        );

        this.updatingFavoriteIds.delete(event.id);

        this.saveCurrentState();

        if (wasFavorite) {
          this.feedback.remove('Event removed from your favorites', 'Favorites');
        } else {
          this.feedback.success('Event added to your favorites', 'Favorites');
        }
      },

      error: (error) => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to update favorite:', error);

        this.feedback.error(
          wasFavorite
            ? 'Could not remove this event from your favorites.'
            : 'Could not add this event to your favorites.',
          'Favorites',
        );
      },
    });
  }
}
