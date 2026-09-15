import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { ReviewRequest, ReviewResponse } from '../models/review.model';

@Injectable({
  providedIn: 'root',
})
export class ReviewsService {
  private readonly http = inject(HttpClient);

  getEventReviews(
    eventId: number,
    pageNumber = 1,
    pageSize = 20,
  ): Observable<PaginatedResult<ReviewResponse>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

    return this.http.get<PaginatedResult<ReviewResponse>>(
      `${environment.apiBaseUrl}/events/${eventId}/reviews`,
      { params },
    );
  }

  createReview(eventId: number, request: ReviewRequest): Observable<ReviewResponse> {
    return this.http.post<ReviewResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/reviews`,
      request,
    );
  }

  updateReview(eventId: number, request: ReviewRequest): Observable<ReviewResponse> {
    return this.http.put<ReviewResponse>(
      `${environment.apiBaseUrl}/events/${eventId}/reviews`,
      request,
    );
  }

  deleteReview(eventId: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/events/${eventId}/reviews`);
  }
}
