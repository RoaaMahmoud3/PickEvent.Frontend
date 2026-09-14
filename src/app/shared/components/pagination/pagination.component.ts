import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

type PaginationItem = number | '...';

@Component({
  selector: 'app-pagination',
  standalone: true,
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.css'
})
export class PaginationComponent implements OnChanges {
  @Input() currentPage = 1;
  @Input() totalPages = 1;

  @Output() pageChange = new EventEmitter<number>();

  pages: PaginationItem[] = [];

  ngOnChanges(): void {
  this.buildPages();
}

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;

    this.pageChange.emit(page);
  }

  private buildPages(): void {
    const total = this.totalPages;
    const current = this.currentPage;

    if (total <= 1) {
      this.pages = [];
      return;
    }

    if (total <= 5) {
      this.pages = Array.from({ length: total }, (_, i) => i + 1);
      return;
    }

    if (current <= 3) {
      this.pages = [1, 2, 3, '...', total];
      return;
    }

    if (current >= total - 2) {
      this.pages = [1, '...', total - 2, total - 1, total];
      return;
    }

    this.pages = [1, '...', current, current + 1, '...', total];
  }
}