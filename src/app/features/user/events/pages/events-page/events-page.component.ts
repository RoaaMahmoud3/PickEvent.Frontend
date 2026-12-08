import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ActivatedRoute, ParamMap } from '@angular/router';

import { Subscription } from 'rxjs';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { EventCardComponent } from '../../components/event-card/event-card.component';

import { EventResponse } from '../../models/event.model';

import { EventSort } from '../../../../../shared/models/event-query-params.model';

import { EventsService } from '../../services/events.service';

import { CategoryResponse } from '../../../categories/models/category.model';

import { CategoriesService } from '../../../categories/services/categories.service';

import { FavoritesService } from '../../../favorites/services/favorites.service';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { LanguageService, type Language } from '../../../../../core/services/language.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

// ========================================
// CACHE MODEL
// ========================================

interface EventsPageState {
  userId: number;
  sessionVersion: number;
  routeCategoryId: number | null;

  events: EventResponse[];
  categories: CategoryResponse[];

  eventsLanguage: Language | null;
  categoriesLanguage: Language | null;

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

  favoriteStateRevision: number;

  savedAt: number;
}

// ========================================
// SESSION CACHE
// ========================================

let cachedEventsPage: EventsPageState | null = null;

const EVENTS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [EventCardComponent, PaginationComponent, SkeletonComponent, ErrorStateComponent],
  templateUrl: './events-page.component.html',
  styleUrl: './events-page.component.css',
})
export class EventsPageComponent implements OnInit, OnDestroy {
  // -----------------------------------------
  // DEPENDENCIES
  // -----------------------------------------

  private readonly route = inject(ActivatedRoute);

  private readonly eventsService = inject(EventsService);

  private readonly categoriesService = inject(CategoriesService);

  private readonly favoritesService = inject(FavoritesService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // -----------------------------------------
  // SESSION AND REQUEST STATE
  // -----------------------------------------

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private routeCategoryId: number | null = null;

  private routeInitialized = false;

  private handledLanguageVersion = this.languageService.languageVersion();

  private eventsRequestId = 0;

  private categoriesRequestId = 0;

  private eventsSubscription?: Subscription;

  private categoriesSubscription?: Subscription;

  private eventsLanguage: Language | null = null;

  private categoriesLanguage: Language | null = null;

  private categoriesLoaded = false;

  private resultsCurrent = false;

  private requestedPage = 1;

  private searchTimeout?: ReturnType<typeof setTimeout>;

  private readonly updatingFavoriteIds = new Set<number>();

  private favoriteStateRevision = 0;

  // -----------------------------------------
  // EVENTS AND UI STATE
  // -----------------------------------------

  readonly events = signal<EventResponse[]>([]);

  readonly isLoading = signal(true);

  readonly hasLoadError = signal(false);

  readonly searchTerm = signal('');

  readonly hasSearched = signal(false);

  readonly sort = signal<EventSort>('newest');

  readonly sortOpen = signal(false);

  readonly sortApplied = signal(false);

  readonly currentPage = signal(1);

  readonly totalPages = signal(1);

  readonly pageSize = signal(20);

  readonly pageSizes = [10, 20, 50] as const;

  readonly categories = signal<CategoryResponse[]>([]);

  readonly selectedCategoryId = signal<number | null>(null);

  readonly categoryOpen = signal(false);

  readonly cities: ReadonlyArray<{
    id: number;
    nameKey: TranslationKey;
  }> = [
    { id: 2, nameKey: 'events.city.cairo' },
    { id: 1, nameKey: 'events.city.giza' },
  ];

  readonly selectedCityId = signal<number | null>(null);

  readonly cityOpen = signal(false);

  readonly selectedDate = signal<string | null>(null);

  readonly dateOpen = signal(false);

  readonly maxPrice = signal<number | null>(null);

  readonly priceOpen = signal(false);

  readonly freeOnly = signal(false);

  readonly sortOptions: readonly EventSort[] = [
    'newest',
    'oldest',
    'titleAsc',
    'titleDesc',
    'priceAsc',
    'priceDesc',
  ];

  readonly sortLabels: Record<EventSort, TranslationKey> = {
    newest: 'events.sort.newest',
    oldest: 'events.sort.oldest',
    titleAsc: 'events.sort.titleAsc',
    titleDesc: 'events.sort.titleDesc',
    priceAsc: 'events.sort.priceAsc',
    priceDesc: 'events.sort.priceDesc',
  };

  readonly selectedCategoryName = computed(() => {
    const category = this.categories().find((item) => item.id === this.selectedCategoryId());

    return category ? this.getCategoryDisplayName(category) : this.translation.t('events.category');
  });

  readonly selectedCityName = computed(() => {
    const city = this.cities.find((item) => item.id === this.selectedCityId());

    return this.translation.t(city?.nameKey ?? 'events.city');
  });

  readonly selectedDateLabel = computed(() => {
    const date = this.selectedDate();

    return date ? this.localeFormat.formatDateKey(date) : this.translation.t('events.date');
  });

  readonly maxPriceLabel = computed(() => {
    const price = this.maxPrice();

    return price === null
      ? this.translation.t('events.price')
      : this.translation.t('events.upToPrice', {
          price: this.localeFormat.formatNumber(price),
        });
  });

  // -----------------------------------------
  // LIFECYCLE
  // -----------------------------------------

  constructor() {
    // ========================================
    // LANGUAGE EFFECT
    // ========================================

    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (!this.routeInitialized || version === this.handledLanguageVersion) {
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
        if (!this.routeInitialized || !this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();
      });
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.handleRouteCategoryChange(this.parseCategoryId(params));
    });
  }

  ngOnDestroy(): void {
    this.saveCurrentState();

    this.cancelSearchTimeout();

    this.cancelEventsRequest();

    this.cancelCategoriesRequest();
  }

  // -----------------------------------------
  // SESSION
  // -----------------------------------------

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // -----------------------------------------
  // LANGUAGE
  // -----------------------------------------

  private handleLanguageChange(): void {
    if (!this.isSameSession()) {
      return;
    }

    if (this.searchTimeout !== undefined) {
      this.hasSearched.set(true);
    }

    this.cancelSearchTimeout();

    this.cancelEventsRequest();

    this.cancelCategoriesRequest();

    this.resultsCurrent = false;

    this.categoriesLoaded = false;

    this.eventsLanguage = null;

    this.categoriesLanguage = null;

    this.events.set([]);

    this.categories.set([]);

    this.closeDropdowns();

    this.loadCategories();

    this.loadEvents(this.requestedPage);
  }

  getCategoryDisplayName(category: CategoryResponse): string {
    return category.displayName?.trim() || category.name;
  }

  private closeDropdowns(): void {
    this.sortOpen.set(false);

    this.categoryOpen.set(false);

    this.cityOpen.set(false);

    this.dateOpen.set(false);

    this.priceOpen.set(false);
  }

  // -----------------------------------------
  // ROUTE PARAMETERS
  // -----------------------------------------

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

      this.handledLanguageVersion = this.languageService.languageVersion();

      const restored = this.restorePreviousState();

      if (restored) {
        if (!this.categoriesLoaded) {
          this.loadCategories();
        }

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

    if (this.routeCategoryId === categoryId) {
      return;
    }

    this.cancelSearchTimeout();

    this.routeCategoryId = categoryId;

    this.selectedCategoryId.set(categoryId);

    this.categoryOpen.set(false);

    this.loadEvents(1);
  }

  // -----------------------------------------
  // CACHE
  // -----------------------------------------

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

    if (cached.routeCategoryId !== this.routeCategoryId) {
      return false;
    }

    const language = this.languageService.language();

    const validEvents = cached.resultsCurrent && cached.eventsLanguage === language;

    const validCategories = cached.categoriesLoaded && cached.categoriesLanguage === language;

    this.events.set(
      validEvents
        ? this.favoritesService.reconcileEvents(cached.events, cached.favoriteStateRevision)
        : [],
    );

    this.favoriteStateRevision = this.favoritesService.getMutationRevision();

    this.categories.set(validCategories ? [...cached.categories] : []);

    this.eventsLanguage = validEvents ? cached.eventsLanguage : null;

    this.categoriesLanguage = validCategories ? cached.categoriesLanguage : null;

    this.categoriesLoaded = validCategories;

    this.resultsCurrent = validEvents;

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

    this.closeDropdowns();

    // Valid same-language cached results must not show a skeleton.

    this.isLoading.set(!validEvents);

    this.hasLoadError.set(false);

    return true;
  }

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    this.events.set(
      this.favoritesService.reconcileEvents(this.events(), this.favoriteStateRevision),
    );

    this.favoriteStateRevision = this.favoritesService.getMutationRevision();

    cachedEventsPage = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      routeCategoryId: this.routeCategoryId,

      events: [...this.events()],

      categories: [...this.categories()],

      eventsLanguage: this.eventsLanguage,

      categoriesLanguage: this.categoriesLanguage,

      categoriesLoaded: this.categoriesLoaded,

      resultsCurrent:
        this.resultsCurrent &&
        this.searchTimeout === undefined &&
        this.updatingFavoriteIds.size === 0,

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

      favoriteStateRevision: this.favoriteStateRevision,

      savedAt: Date.now(),
    };
  }

  private invalidateResults(): void {
    this.cancelEventsRequest();

    this.resultsCurrent = false;

    cachedEventsPage = null;
  }

  private cancelEventsRequest(): void {
    this.eventsRequestId++;

    this.eventsSubscription?.unsubscribe();

    this.eventsSubscription = undefined;
  }

  private cancelCategoriesRequest(): void {
    this.categoriesRequestId++;

    this.categoriesSubscription?.unsubscribe();

    this.categoriesSubscription = undefined;
  }

  private cancelSearchTimeout(): void {
    if (this.searchTimeout !== undefined) {
      clearTimeout(this.searchTimeout);

      this.searchTimeout = undefined;
    }
  }

  // -----------------------------------------
  // CATEGORIES API
  // -----------------------------------------

  loadCategories(): void {
    if (!this.isSameSession()) {
      return;
    }

    this.cancelCategoriesRequest();

    const requestId = this.categoriesRequestId;

    const language = this.languageService.language();

    const languageVersion = this.languageService.languageVersion();

    this.categoriesSubscription = this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (
            requestId !== this.categoriesRequestId ||
            languageVersion !== this.languageService.languageVersion() ||
            !this.isSameSession()
          ) {
            return;
          }

          this.categories.set(response);

          this.categoriesLanguage = language;

          this.categoriesLoaded = true;

          this.saveCurrentState();
        },

        error: (error) => {
          if (
            requestId !== this.categoriesRequestId ||
            languageVersion !== this.languageService.languageVersion() ||
            !this.isSameSession()
          ) {
            return;
          }

          this.categoriesLoaded = false;

          console.error('Categories error:', error);
        },
      });
  }

  // -----------------------------------------
  // EVENTS API
  // -----------------------------------------

  loadEvents(pageNumber: number = 1): void {
    if (!this.isSameSession()) {
      return;
    }

    this.requestedPage = pageNumber;

    this.invalidateResults();

    const requestId = this.eventsRequestId;

    const language = this.languageService.language();

    const languageVersion = this.languageService.languageVersion();

    const favoriteRevision = this.favoritesService.getMutationRevision();

    this.isLoading.set(true);

    this.hasLoadError.set(false);

    this.eventsSubscription = this.eventsService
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
          if (!this.isCurrentEventsRequest(requestId, languageVersion)) {
            return;
          }

          const events = this.favoritesService.reconcileEvents(response.data, favoriteRevision);

          this.events.set(events);

          this.favoriteStateRevision = this.favoritesService.getMutationRevision();

          this.currentPage.set(response.currentPage);

          this.totalPages.set(response.totalPages);

          this.requestedPage = response.currentPage;

          this.eventsLanguage = language;

          this.resultsCurrent = true;

          this.isLoading.set(false);

          this.hasLoadError.set(false);

          this.saveCurrentState();
        },

        error: (error: HttpErrorResponse) => {
          if (!this.isCurrentEventsRequest(requestId, languageVersion)) {
            return;
          }

          if (
            pageNumber > 1 &&
            error.status === 400 &&
            error.error?.title === 'Event.PageOutOfRange'
          ) {
            this.loadEvents(1);

            return;
          }

          console.error('Events error:', error);

          this.resultsCurrent = false;

          this.isLoading.set(false);

          this.hasLoadError.set(true);

          this.saveCurrentState();
        },
      });
  }

  private isCurrentEventsRequest(requestId: number, languageVersion: number): boolean {
    return (
      requestId === this.eventsRequestId &&
      languageVersion === this.languageService.languageVersion() &&
      this.isSameSession()
    );
  }

  // -----------------------------------------
  // RETRY
  // -----------------------------------------

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.cancelSearchTimeout();

    if (!this.categoriesLoaded) {
      this.loadCategories();
    }

    this.loadEvents(this.requestedPage);
  }

  // -----------------------------------------
  // SEARCH
  // -----------------------------------------

  onSearchInput(value: string): void {
    this.searchTerm.set(value);

    this.cancelSearchTimeout();

    this.requestedPage = 1;

    this.invalidateResults();

    this.isLoading.set(true);

    this.hasLoadError.set(false);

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

  // -----------------------------------------
  // SORT
  // -----------------------------------------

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

    this.loadEvents(1);
  }

  // -----------------------------------------
  // CATEGORY
  // -----------------------------------------

  toggleCategory(): void {
    this.categoryOpen.update((value) => !value);

    if (
      this.categoryOpen() &&
      !this.categoriesLoaded &&
      (!this.categoriesSubscription || this.categoriesSubscription.closed)
    ) {
      this.loadCategories();
    }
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

  // -----------------------------------------
  // CITY
  // -----------------------------------------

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

  // -----------------------------------------
  // DATE
  // -----------------------------------------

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

  // -----------------------------------------
  // PRICE
  // -----------------------------------------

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

  clearMaxPrice(): void {
    this.cancelSearchTimeout();

    this.maxPrice.set(null);

    this.priceOpen.set(false);

    this.loadEvents(1);
  }

  clearPrice(): void {
    this.clearMaxPrice();
  }

  // -----------------------------------------
  // FREE ONLY
  // -----------------------------------------

  toggleFreeOnly(): void {
    this.cancelSearchTimeout();

    this.freeOnly.update((value) => !value);

    this.loadEvents(1);
  }

  // -----------------------------------------
  // PAGINATION
  // -----------------------------------------

  changePageSize(value: string): void {
    const size = Number(value);

    if (!Number.isInteger(size) || !this.pageSizes.some((option) => option === size)) {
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

  // -----------------------------------------
  // FAVORITES
  // -----------------------------------------

  toggleFavorite(event: EventResponse): void {
    if (
      !this.isSameSession() ||
      this.updatingFavoriteIds.has(event.id) ||
      this.favoritesService.isUpdatingFavorite(event.id)
    ) {
      return;
    }

    this.reconcileFavoriteState();

    const currentEvent = this.events().find((item) => item.id === event.id);

    if (!currentEvent) {
      return;
    }

    const wasFavorite = currentEvent.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    this.updatingFavoriteIds.add(event.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        this.reconcileFavoriteState();

        this.saveCurrentState();

        const title = this.translation.t('nav.favorites');

        if (wasFavorite) {
          this.feedback.remove(this.translation.t('favorites.removed'), title);
        } else {
          this.feedback.success(this.translation.t('favorites.added'), title);
        }
      },

      error: (error) => {
        this.updatingFavoriteIds.delete(event.id);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to update favorite:', error);

        this.feedback.error(
          this.translation.t(wasFavorite ? 'favorites.removeError' : 'favorites.addError'),
          this.translation.t('nav.favorites'),
        );

        this.saveCurrentState();
      },
    });
  }

  // ========================================
  // REACTIVE FAVORITE SYNCHRONIZATION
  // ========================================

  private reconcileFavoriteState(): void {
    if (!this.isSameSession()) {
      return;
    }

    this.events.set(
      this.favoritesService.reconcileEvents(this.events(), this.favoriteStateRevision),
    );

    this.favoriteStateRevision = this.favoritesService.getMutationRevision();
  }
}
