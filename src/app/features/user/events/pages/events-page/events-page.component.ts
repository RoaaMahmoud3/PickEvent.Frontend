import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { EventCardComponent } from '../../components/event-card/event-card.component';
import { EventResponse } from '../../models/event.model';
import { EventQueryParams, EventSort } from '../../../../../shared/models/event-query-params.model';
import { EventsService } from '../../services/events.service';
import { CategoryResponse } from '../../../categories/models/category.model';
import { CategoriesService } from '../../../categories/services/categories.service';
import { FavoritesService } from '../../../favorites/services/favorites.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [EventCardComponent, PaginationComponent],
  templateUrl: './events-page.component.html',
  styleUrl: './events-page.component.css',
})
export class EventsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventsService = inject(EventsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly feedback = inject(UiFeedbackService);

  events = signal<EventResponse[]>([]);

  searchTerm = signal('');
  hasSearched = signal(false);

  sort = signal<EventSort>('newest');
  sortOpen = signal(false);
  sortApplied = signal(false);

  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = signal(20);

  categories = signal<CategoryResponse[]>([]);
  selectedCategoryId = signal<number | null>(null);
  categoryOpen = signal(false);

  readonly cities = [
    { id: 2, name: 'Cairo' },
    { id: 1, name: 'Giza' },
  ];

  selectedCityId = signal<number | null>(null);
  cityOpen = signal(false);

  selectedDate = signal<string | null>(null);
  dateOpen = signal(false);

  maxPrice = signal<number | null>(null);
  priceOpen = signal(false);

  freeOnly = signal(false);

  readonly sortLabels: Record<EventSort, string> = {
    newest: 'Newest',
    oldest: 'Oldest',
    titleAsc: 'Title A–Z',
    titleDesc: 'Title Z–A',
    priceAsc: 'Price Low–High',
    priceDesc: 'Price High–Low',
  };

  private searchTimeout?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    const categoryId = Number(this.route.snapshot.queryParamMap.get('categoryId'));

    if (categoryId) {
      this.selectedCategoryId.set(categoryId);
    }

    this.loadCategories();
    this.loadEvents();
  }

  loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response);
      },
      error: (error) => {
        console.error('Categories error:', error);
      },
    });
  }

  loadEvents(pageNumber: number = 1): void {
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
      .subscribe({
        next: (response) => {
          this.events.set(response.data);
          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);
        },
        error: (error) => {
          console.error('Events error:', error);
        },
      });
  }

  onSearchInput(value: string): void {
    this.searchTerm.set(value);

    clearTimeout(this.searchTimeout);

    this.searchTimeout = setTimeout(() => {
      this.hasSearched.set(true);
      this.loadEvents(1);
    }, 400);
  }

  searchEvents(): void {
    clearTimeout(this.searchTimeout);

    this.hasSearched.set(true);
    this.loadEvents(1);
  }

  toggleSort(): void {
    this.sortOpen.update((value) => !value);
  }

  selectSort(sort: EventSort): void {
    this.sort.set(sort);
    this.sortApplied.set(true);
    this.sortOpen.set(false);
    this.loadEvents(1);
  }

  clearSort(): void {
    this.sort.set('newest');
    this.sortApplied.set(false);
    this.loadEvents(1);
  }

  toggleCategory(): void {
    this.categoryOpen.update((value) => !value);
  }

  selectCategory(categoryId: number): void {
    this.selectedCategoryId.set(categoryId);
    this.categoryOpen.set(false);
    this.loadEvents(1);
  }

  clearCategory(): void {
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

  toggleCity(): void {
    this.cityOpen.update((value) => !value);
  }

  selectCity(cityId: number): void {
    this.selectedCityId.set(cityId);
    this.cityOpen.set(false);
    this.loadEvents(1);
  }

  clearCity(): void {
    this.selectedCityId.set(null);
    this.cityOpen.set(false);
    this.loadEvents(1);
  }

  selectedCityName(): string {
    return this.cities.find((city) => city.id === this.selectedCityId())?.name ?? 'City';
  }

  toggleDate(): void {
    this.dateOpen.update((value) => !value);
  }

  selectDate(value: string): void {
    if (!value) return;

    this.selectedDate.set(value);
    this.dateOpen.set(false);
    this.loadEvents(1);
  }

  clearDate(): void {
    this.selectedDate.set(null);
    this.dateOpen.set(false);
    this.loadEvents(1);
  }

  togglePrice(): void {
    this.priceOpen.update((value) => !value);
  }

  applyMaxPrice(value: string): void {
    const price = Number(value);

    if (!value || price < 0) return;

    this.maxPrice.set(price);
    this.priceOpen.set(false);
    this.loadEvents(1);
  }

  clearPrice(): void {
    this.maxPrice.set(null);
    this.priceOpen.set(false);
    this.loadEvents(1);
  }

  toggleFreeOnly(): void {
    this.freeOnly.update((value) => !value);
    this.loadEvents(1);
  }

  changePageSize(value: string): void {
    this.pageSize.set(Number(value));
    this.loadEvents(1);
  }

  onPageChange(pageNumber: number): void {
    this.loadEvents(pageNumber);
  }

  toggleFavorite(event: EventResponse): void {
    const wasFavorite = event.isFavorite;

    const request = wasFavorite
      ? this.favoritesService.removeFavorite(event.id)
      : this.favoritesService.addFavorite(event.id);

    request.subscribe({
      next: () => {
        this.events.update((items) =>
          items.map((item) =>
            item.id === event.id ? { ...item, isFavorite: !item.isFavorite } : item,
          ),
        );

        if (wasFavorite) {
          this.feedback.remove('Event removed from your favorites', 'Favorites');
        } else {
          this.feedback.success('Event added to your favorites', 'Favorites');
        }
      },

      error: (error) => {
        console.error('Failed to update favorite', error);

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
