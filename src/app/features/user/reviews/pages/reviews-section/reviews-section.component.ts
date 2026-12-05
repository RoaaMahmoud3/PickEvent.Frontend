import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  ViewChild,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { ReviewFormComponent } from '../../components/review-form/review-form.component';
import { ReviewItemComponent } from '../../components/review-item/review-item.component';

import { ReviewRequest, ReviewResponse } from '../../models/review.model';

import { ReviewsService } from '../../services/reviews.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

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
export class ReviewsSectionComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly reviewsService = inject(ReviewsService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly eventId = input.required<number>();

  readonly reviewsChanged = output<void>();

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private activeEventId: number | null = null;

  private eventVersion = 0;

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

  readonly reviewsError = signal<TranslationKey | null>(null);

  readonly myReviewError = signal<TranslationKey | null>(null);

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private reviewsRequestId = 0;

  private myReviewRequestId = 0;

  private reviewsRequest?: Subscription;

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

  constructor() {
    effect(() => {
      const eventId = this.eventId();

      untracked(() => {
        if (
          this.activeEventId === eventId ||
          !this.isSameSession() ||
          !Number.isSafeInteger(eventId) ||
          eventId <= 0
        ) {
          return;
        }

        this.initializeEvent(eventId);
      });
    });

    this.destroyRef.onDestroy(() => {
      this.eventVersion++;

      this.cancelReviewsRequest();

      this.myReviewRequestId++;
    });
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  private isActiveEvent(version: number): boolean {
    return (
      !this.destroyRef.destroyed &&
      this.isSameSession() &&
      version === this.eventVersion &&
      this.activeEventId === this.eventId()
    );
  }

  // ========================================
  // INITIALIZE EVENT
  // ========================================

  private initializeEvent(eventId: number): void {
    this.eventVersion++;

    this.cancelReviewsRequest();

    this.myReviewRequestId++;

    this.activeEventId = eventId;

    this.reviews.set([]);

    this.myReview.set(null);

    this.editingReview.set(null);

    this.currentPage.set(1);

    this.totalPages.set(1);

    this.totalCount.set(0);

    this.requestedReviewsPage = 1;

    this.reviewsError.set(null);

    this.myReviewError.set(null);

    this.showDeleteModal.set(false);

    this.isSubmitting.set(false);

    this.isDeleting.set(false);

    this.isLoading.set(true);

    this.isMyReviewLoading.set(true);

    this.loadReviews(1);

    this.loadMyReview(1);
  }

  // ========================================
  // CANCEL REVIEWS REQUEST
  // ========================================

  private cancelReviewsRequest(): void {
    this.reviewsRequestId++;

    this.reviewsRequest?.unsubscribe();

    this.reviewsRequest = undefined;
  }

  // ========================================
  // LOAD REVIEWS
  // ========================================

  loadReviews(pageNumber = 1): void {
    if (
      !this.isActiveEvent(this.eventVersion) ||
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1
    ) {
      return;
    }

    this.cancelReviewsRequest();

    const requestId = this.reviewsRequestId;

    const version = this.eventVersion;

    this.requestedReviewsPage = pageNumber;

    this.isLoading.set(true);

    this.reviewsError.set(null);

    const isCurrent = (): boolean =>
      this.isActiveEvent(version) && requestId === this.reviewsRequestId;

    this.reviewsRequest = this.reviewsService
      .getEventReviews(this.eventId(), pageNumber, this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          this.reviews.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(Math.max(1, response.totalPages));

          this.totalCount.set(response.totalCount);

          this.requestedReviewsPage = response.currentPage;

          this.isLoading.set(false);

          this.reviewsError.set(null);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load reviews:', error);

          this.isLoading.set(false);

          this.reviewsError.set('reviews.loadError');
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
    const version = this.eventVersion;

    if (!this.isActiveEvent(version)) {
      return;
    }

    const currentUserId = this.authService.getUserId();

    if (!currentUserId) {
      this.myReviewRequestId++;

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

    const isCurrent = (): boolean =>
      this.isActiveEvent(version) && requestId === this.myReviewRequestId;

    this.reviewsService
      .getEventReviews(this.eventId(), pageNumber, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          const ownReview = response.data.find((review) => review.userId === currentUserId);

          if (ownReview) {
            this.myReview.set(ownReview);

            this.isMyReviewLoading.set(false);

            this.myReviewError.set(null);

            return;
          }

          if (response.nextPage && response.nextPage > pageNumber) {
            this.loadMyReview(response.nextPage, requestId);

            return;
          }

          this.myReview.set(null);

          this.isMyReviewLoading.set(false);

          this.myReviewError.set(null);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to find current user review:', error);

          this.isMyReviewLoading.set(false);

          this.myReviewError.set('reviews.ownReviewError');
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
      !this.isActiveEvent(this.eventVersion) ||
      this.pageUserId === null ||
      this.isSubmitting() ||
      this.isDeleting() ||
      this.isMyReviewLoading() ||
      this.myReviewError() ||
      !Number.isInteger(request.rating) ||
      request.rating < 1 ||
      request.rating > 5 ||
      !request.comment.trim() ||
      request.comment.trim().length > 500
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
    const version = this.eventVersion;

    this.isSubmitting.set(true);

    this.reviewsService.createReview(this.eventId(), request).subscribe({
      next: (createdReview) => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        this.myReviewRequestId++;

        this.isSubmitting.set(false);

        this.isMyReviewLoading.set(false);

        this.myReview.set(createdReview);

        this.myReviewError.set(null);

        this.reviewsChanged.emit();

        this.feedback.success(
          this.translation.t('reviews.created'),
          this.translation.t('reviews.title'),
        );

        this.loadReviews(1);
      },

      error: (error) => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        console.error('Create review error:', error);

        this.isSubmitting.set(false);

        const errorTitle = error?.error?.title;

        if (errorTitle === 'Review.BookingRequired') {
          this.feedback.error(
            this.translation.t('reviews.bookingRequired'),
            this.translation.t('reviews.notAllowed'),
          );

          return;
        }

        if (errorTitle === 'Review.AlreadyExists') {
          this.feedback.error(
            this.translation.t('reviews.alreadyExists'),
            this.translation.t('reviews.alreadyExistsTitle'),
          );

          this.loadMyReview(1);

          return;
        }

        this.feedback.error(
          this.translation.t('reviews.createError'),
          this.translation.t('reviews.title'),
        );
      },
    });
  }

  // ========================================
  // UPDATE REVIEW
  // ========================================

  private updateReview(request: ReviewRequest): void {
    const version = this.eventVersion;

    this.isSubmitting.set(true);

    this.reviewsService.updateReview(this.eventId(), request).subscribe({
      next: (updatedReview) => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        this.myReviewRequestId++;

        this.isSubmitting.set(false);

        this.isMyReviewLoading.set(false);

        this.myReview.set(updatedReview);

        this.myReviewError.set(null);

        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.feedback.success(
          this.translation.t('reviews.updated'),
          this.translation.t('reviews.title'),
        );

        this.loadReviews(this.currentPage());
      },

      error: (error) => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        console.error('Update review error:', error);

        this.isSubmitting.set(false);

        this.feedback.error(
          this.translation.t('reviews.updateError'),
          this.translation.t('reviews.title'),
        );
      },
    });
  }

  // ========================================
  // EDIT REVIEW
  // ========================================

  startEdit(review: ReviewResponse): void {
    if (
      !this.isActiveEvent(this.eventVersion) ||
      this.isSubmitting() ||
      this.isDeleting() ||
      this.isMyReviewLoading() ||
      this.myReviewError() ||
      this.myReview()?.id !== review.id
    ) {
      return;
    }

    if (this.editingReview()?.id === review.id) {
      return;
    }

    this.editingReview.set(review);
  }

  cancelEdit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.editingReview.set(null);
  }

  // ========================================
  // DELETE MODAL
  // ========================================

  openDeleteModal(): void {
    if (
      !this.isActiveEvent(this.eventVersion) ||
      !this.myReview() ||
      this.isSubmitting() ||
      this.isDeleting()
    ) {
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
    if (
      !this.isActiveEvent(this.eventVersion) ||
      this.isDeleting() ||
      this.isSubmitting() ||
      !this.myReview() ||
      !this.showDeleteModal()
    ) {
      return;
    }

    const version = this.eventVersion;

    this.isDeleting.set(true);

    this.reviewsService.deleteReview(this.eventId()).subscribe({
      next: () => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        this.myReviewRequestId++;

        this.isDeleting.set(false);

        this.isMyReviewLoading.set(false);

        this.showDeleteModal.set(false);

        this.myReview.set(null);

        this.myReviewError.set(null);

        this.editingReview.set(null);

        this.reviewsChanged.emit();

        this.feedback.remove(
          this.translation.t('reviews.deleted'),
          this.translation.t('reviews.title'),
        );

        const remainingReviews = Math.max(0, this.totalCount() - 1);

        const remainingPages = Math.max(1, Math.ceil(remainingReviews / this.pageSize));

        const targetPage = Math.min(this.currentPage(), remainingPages);

        this.loadReviews(targetPage);
      },

      error: (error) => {
        if (!this.isActiveEvent(version)) {
          return;
        }

        console.error('Delete review error:', error);

        this.isDeleting.set(false);

        this.feedback.error(
          this.translation.t('reviews.deleteError'),
          this.translation.t('reviews.title'),
        );
      },
    });
  }

  // ========================================
  // PAGINATION
  // ========================================

  changePage(page: number): void {
    if (
      this.isSubmitting() ||
      this.isDeleting() ||
      !Number.isSafeInteger(page) ||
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

  scrollReviews(direction: 'previous' | 'next'): void {
    const container = this.reviewsScroller?.nativeElement;

    if (!container) {
      return;
    }

    const isRtl = getComputedStyle(container).direction === 'rtl';

    const scrollAmount = container.clientWidth * 0.8;

    const multiplier = direction === 'next' ? 1 : -1;

    container.scrollBy({
      left: scrollAmount * multiplier * (isRtl ? -1 : 1),

      behavior: 'smooth',
    });
  }
}
