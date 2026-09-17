export type EventSort =
  | 'titleAsc'
  | 'titleDesc'
  | 'priceAsc'
  | 'priceDesc'
  | 'newest'
  | 'oldest';

export interface EventQueryParams {
  search?: string;
  categoryId?: number;
  cityId?: number;
  areaId?: number;
  organizerId?: number;
  maxPrice?: number;
  freeOnly?: boolean;
  date?: string;
  sort?: EventSort;
  pageNumber?: number;
  pageSize?: number;
}