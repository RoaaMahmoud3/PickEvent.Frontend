import {
  Component,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { ToastrService } from '@openng/ngx-toastr';

import { AuthService } from '../../../../auth/services/auth.service';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

import { ReviewFormComponent } from '../../components/review-form/review-form.component';
import { ReviewItemComponent } from '../../components/review-item/review-item.component';

import { ReviewRequest, ReviewResponse } from '../../models/review.model';

import { ReviewsService } from '../../services/reviews.service';

@Component({
  selector: 'app-reviews-section',
  standalone: true,
  imports: [ReviewItemComponent, ReviewFormComponent, PaginationComponent],
  templateUrl: './reviews-section.component.html',
  styleUrl: './reviews-section.component.css',
})
export class ReviewsSectionComponent implements OnInit {
  private readonly reviewsService = inject(ReviewsService);
  private readonly toastrService = inject(ToastrService);
  private readonly authService = inject(AuthService);

  readonly eventId = input.required<number>();
  readonly reviewsChanged = output<void>();

  readonly reviews = signal<ReviewResponse[]>([]);
  readonly myReview = signal<ReviewResponse | null>(null);
  readonly editingReview = signal<ReviewResponse | null>(null);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly isDeleting = signal(false);

  readonly showDeleteModal = signal(false);

  private readonly pageSize = 6;

  @ViewChild('reviewsScroller')
  private reviewsScroller?: ElementRef<HTMLDivElement>;

  ngOnInit(): void {
    this.loadReviews();
    this.loadMyReview();
  }

  loadReviews(pageNumber = 1): void {
    this.isLoading.set(true);

    this.reviewsService.getEventReviews(this.eventId(), pageNumber, this.pageSize).subscribe({
      next: (response) => {
        this.reviews.set(response.data);
        this.currentPage.set(response.currentPage);
        this.totalPages.set(response.totalPages);
        this.totalCount.set(response.totalCount);

        this.isLoading.set(false);
      },

      error: (error) => {
        console.error('Failed to load reviews:', error);

        this.isLoading.set(false);

        this.toastrService.error('Could not load reviews.', 'Reviews');
      },
    });
  }

  private loadMyReview(pageNumber = 1): void {
    const currentUserId = this.authService.getUserId();

    if (!currentUserId) {
      this.myReview.set(null);
      return;
    }

    this.reviewsService.getEventReviews(this.eventId(), pageNumber, 50).subscribe({
      next: (response) => {
        const ownReview = response.data.find((review) => review.userId === currentUserId);

        if (ownReview) {
          this.myReview.set(ownReview);
          return;
        }

        if (response.nextPage) {
          this.loadMyReview(response.nextPage);
          return;
        }

        this.myReview.set(null);
      },

      error: (error) => {
        console.error('Failed to find current user review:', error);

        this.myReview.set(null);
      },
    });
  }

  saveReview(request: ReviewRequest): void {
    if (this.isSubmitting()) {
      return;
    }

    if (this.editingReview()) {
      this.updateReview(request);
      return;
    }

    this.createReview(request);
  }

  private createReview(request: ReviewRequest): void {
    this.isSubmitting.set(true);

    this.reviewsService.createReview(this.eventId(), request).subscribe({
      next: (createdReview) => {
        this.isSubmitting.set(false);

        this.myReview.set(createdReview);
        this.reviewsChanged.emit();

        this.toastrService.success('Your review was added successfully.', 'Reviews');

        this.loadReviews(1);
      },

      error: (error) => {
        console.error('Create review error:', error);

        this.isSubmitting.set(false);

        const errorTitle = error?.error?.title;

        const errorDetail = error?.error?.detail;

        if (errorTitle === 'Review.BookingRequired') {
          this.toastrService.error(
            errorDetail ?? 'A confirmed booking is required to review this event.',
            'Review not allowed',
          );

          return;
        }

        if (errorTitle === 'Review.AlreadyExists') {
          this.toastrService.error(
            errorDetail ?? 'You have already reviewed this event.',
            'Review already exists',
          );

          return;
        }

        this.toastrService.error(errorDetail ?? 'Could not add your review.', 'Reviews');
      },
    });
  }

  private updateReview(request: ReviewRequest): void {
    this.isSubmitting.set(true);

    this.reviewsService.updateReview(this.eventId(), request).subscribe({
      next: (updatedReview) => {
        this.isSubmitting.set(false);

        this.myReview.set(updatedReview);
        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.toastrService.success('Your review was updated successfully.', 'Reviews');

        this.loadReviews(this.currentPage());
      },

      error: (error) => {
        console.error('Update review error:', error);

        this.isSubmitting.set(false);

        const errorDetail = error?.error?.detail;

        this.toastrService.error(errorDetail ?? 'Could not update your review.', 'Reviews');
      },
    });
  }

  startEdit(review: ReviewResponse): void {
    this.editingReview.set(review);
  }

  cancelEdit(): void {
    this.editingReview.set(null);
  }

  openDeleteModal(): void {
    if (!this.myReview()) {
      return;
    }

    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) {
      return;
    }

    this.showDeleteModal.set(false);
  }

  confirmDelete(): void {
    if (this.isDeleting()) {
      return;
    }

    this.isDeleting.set(true);

    this.reviewsService.deleteReview(this.eventId()).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.showDeleteModal.set(false);

        this.myReview.set(null);
        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.toastrService.success('Your review was deleted successfully.', 'Reviews');

        const remainingReviews = this.totalCount() - 1;

        const targetPage =
          remainingReviews > 0 && this.reviews().length === 1 && this.currentPage() > 1
            ? this.currentPage() - 1
            : this.currentPage();

        this.loadReviews(targetPage);
      },

      error: (error) => {
        console.error('Delete review error:', error);

        this.isDeleting.set(false);

        const errorDetail = error?.error?.detail;

        this.toastrService.error(errorDetail ?? 'Could not delete your review.', 'Reviews');
      },
    });
  }

  changePage(page: number): void {
    this.loadReviews(page);
  }

  scrollReviews(direction: 'left' | 'right'): void {
    const container = this.reviewsScroller?.nativeElement;

    if (!container) {
      return;
    }

    const scrollAmount = container.clientWidth * 0.8;

    container.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  }
}
