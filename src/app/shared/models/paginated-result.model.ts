export interface PaginatedResult<T> {
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  currentPageCount: number;
  previousPage: number | null;
  nextPage: number | null;
  data: T[];
}