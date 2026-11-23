import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  ViewChild,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../auth/services/auth.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { ReviewFormComponent } from '../../components/review-form/review-form.component';
import { ReviewItemComponent } from '../../components/review-item/review-item.component';

import { ReviewRequest, ReviewResponse } from '../../models/review.model';
import { ReviewsService } from '../../services/reviews.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

@Component({
  selector: 'app-reviews-section',
  standalone: true,
  imports: [
    ReviewItemComponent,
    ReviewFormComponent,
    PaginationComponent,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './reviews-section.component.html',
  styleUrl: './reviews-section.component.css',
})
export class ReviewsSectionComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly reviewsService = inject(ReviewsService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly eventId = input.required<number>();
  readonly reviewsChanged = output<void>();

  // ========================================
  // REVIEW STATE
  // ========================================

  readonly reviews = signal<ReviewResponse[]>([]);
  readonly myReview = signal<ReviewResponse | null>(null);
  readonly editingReview = signal<ReviewResponse | null>(null);

  // ========================================
  // PAGINATION
  // ========================================

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  private readonly pageSize = 6;
  private requestedReviewsPage = 1;

  // ========================================
  // LOADING STATE
  // ========================================

  readonly isLoading = signal(false);
  readonly isMyReviewLoading = signal(true);

  readonly isSubmitting = signal(false);
  readonly isDeleting = signal(false);

  // ========================================
  // ERROR STATE
  // ========================================

  readonly reviewsError = signal<string | null>(null);
  readonly myReviewError = signal<string | null>(null);

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private reviewsRequestId = 0;
  private myReviewRequestId = 0;

  // ========================================
  // DELETE MODAL
  // ========================================

  readonly showDeleteModal = signal(false);

  // ========================================
  // REVIEWS SCROLLER
  // ========================================

  @ViewChild('reviewsScroller')
  private reviewsScroller?: ElementRef<HTMLDivElement>;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadReviews();
    this.loadMyReview();
  }

  // ========================================
  // LOAD REVIEWS
  // ========================================

  loadReviews(pageNumber = 1): void {
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    const requestId = ++this.reviewsRequestId;

    this.requestedReviewsPage = pageNumber;

    this.isLoading.set(true);
    this.reviewsError.set(null);

    this.reviewsService
      .getEventReviews(this.eventId(), pageNumber, this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.reviewsRequestId) {
            return;
          }

          this.reviews.set(response.data);
          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);
          this.totalCount.set(response.totalCount);

          this.isLoading.set(false);
          this.reviewsError.set(null);
        },

        error: (error) => {
          if (requestId !== this.reviewsRequestId) {
            return;
          }

          console.error('Failed to load reviews:', error);

          this.isLoading.set(false);

          this.reviewsError.set('Could not load reviews. Please try again.');
        },
      });
  }

  // ========================================
  // RETRY REVIEWS
  // ========================================

  retryLoadReviews(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadReviews(this.requestedReviewsPage);
  }

  // ========================================
  // LOAD MY REVIEW
  // ========================================

  private loadMyReview(pageNumber = 1, existingRequestId?: number): void {
    const currentUserId = this.authService.getUserId();

    if (!currentUserId) {
      ++this.myReviewRequestId;

      this.myReview.set(null);
      this.isMyReviewLoading.set(false);
      this.myReviewError.set(null);

      return;
    }

    const requestId = existingRequestId ?? ++this.myReviewRequestId;

    if (pageNumber === 1) {
      this.isMyReviewLoading.set(true);
      this.myReviewError.set(null);
    }

    this.reviewsService
      .getEventReviews(this.eventId(), pageNumber, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.myReviewRequestId) {
            return;
          }

          const ownReview = response.data.find((review) => review.userId === currentUserId);

          if (ownReview) {
            this.myReview.set(ownReview);
            this.isMyReviewLoading.set(false);
            this.myReviewError.set(null);

            return;
          }

          if (response.nextPage) {
            this.loadMyReview(response.nextPage, requestId);
            return;
          }

          this.myReview.set(null);
          this.isMyReviewLoading.set(false);
          this.myReviewError.set(null);
        },

        error: (error) => {
          if (requestId !== this.myReviewRequestId) {
            return;
          }

          console.error('Failed to find current user review:', error);

          this.isMyReviewLoading.set(false);

          this.myReviewError.set('Could not check your review. Please try again.');
        },
      });
  }

  // ========================================
  // RETRY MY REVIEW
  // ========================================

  retryLoadMyReview(): void {
    if (this.isMyReviewLoading()) {
      return;
    }

    this.loadMyReview(1);
  }

  // ========================================
  // SAVE REVIEW
  // ========================================

  saveReview(request: ReviewRequest): void {
    if (
      this.isSubmitting() ||
      this.isDeleting() ||
      this.isMyReviewLoading() ||
      this.myReviewError()
    ) {
      return;
    }

    if (this.editingReview()) {
      this.updateReview(request);
      return;
    }

    if (this.myReview()) {
      return;
    }

    this.createReview(request);
  }

  // ========================================
  // CREATE REVIEW
  // ========================================

  private createReview(request: ReviewRequest): void {
    this.isSubmitting.set(true);

    this.reviewsService.createReview(this.eventId(), request).subscribe({
      next: (createdReview) => {
        ++this.myReviewRequestId;

        this.isSubmitting.set(false);
        this.isMyReviewLoading.set(false);

        this.myReview.set(createdReview);
        this.myReviewError.set(null);

        this.reviewsChanged.emit();

        this.feedback.success('Your review was added successfully.', 'Reviews');

        this.loadReviews(1);
      },

      error: (error) => {
        console.error('Create review error:', error);

        this.isSubmitting.set(false);

        const errorTitle = error?.error?.title;
        const errorDetail = error?.error?.detail;

        if (errorTitle === 'Review.BookingRequired') {
          this.feedback.error(
            errorDetail ?? 'A confirmed booking is required to review this event.',
            'Review not allowed',
          );

          return;
        }

        if (errorTitle === 'Review.AlreadyExists') {
          this.feedback.error(
            errorDetail ?? 'You have already reviewed this event.',
            'Review already exists',
          );

          this.loadMyReview(1);
          return;
        }

        this.feedback.error(errorDetail ?? 'Could not add your review.', 'Reviews');
      },
    });
  }

  // ========================================
  // UPDATE REVIEW
  // ========================================

  private updateReview(request: ReviewRequest): void {
    this.isSubmitting.set(true);

    this.reviewsService.updateReview(this.eventId(), request).subscribe({
      next: (updatedReview) => {
        ++this.myReviewRequestId;

        this.isSubmitting.set(false);
        this.isMyReviewLoading.set(false);

        this.myReview.set(updatedReview);
        this.myReviewError.set(null);
        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.feedback.success('Your review was updated successfully.', 'Reviews');

        this.loadReviews(this.currentPage());
      },

      error: (error) => {
        console.error('Update review error:', error);

        this.isSubmitting.set(false);

        const errorDetail = error?.error?.detail;

        this.feedback.error(errorDetail ?? 'Could not update your review.', 'Reviews');
      },
    });
  }

  // ========================================
  // EDIT REVIEW
  // ========================================

  startEdit(review: ReviewResponse): void {
    if (
      this.isSubmitting() ||
      this.isDeleting() ||
      this.isMyReviewLoading() ||
      this.myReviewError() ||
      this.myReview()?.id !== review.id
    ) {
      return;
    }

    this.editingReview.set(review);
  }

  cancelEdit(): void {
    this.editingReview.set(null);
  }

  // ========================================
  // DELETE MODAL
  // ========================================

  openDeleteModal(): void {
    if (!this.myReview() || this.isSubmitting() || this.isDeleting()) {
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

  // ========================================
  // DELETE REVIEW
  // ========================================

  confirmDelete(): void {
    if (this.isDeleting() || this.isSubmitting() || !this.myReview()) {
      return;
    }

    this.isDeleting.set(true);

    this.reviewsService.deleteReview(this.eventId()).subscribe({
      next: () => {
        ++this.myReviewRequestId;

        this.isDeleting.set(false);
        this.isMyReviewLoading.set(false);
        this.showDeleteModal.set(false);

        this.myReview.set(null);
        this.myReviewError.set(null);
        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.feedback.remove('Your review was deleted successfully.', 'Reviews');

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

        this.feedback.error(errorDetail ?? 'Could not delete your review.', 'Reviews');
      },
    });
  }

  // ========================================
  // PAGINATION
  // ========================================

  changePage(page: number): void {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > this.totalPages() ||
      (page === this.currentPage() && !this.reviewsError())
    ) {
      return;
    }

    this.loadReviews(page);
  }

  // ========================================
  // REVIEWS SCROLLER
  // ========================================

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
