import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import {
  GenerateRecommendationsRequest,
  RecommendedEventsResponse,
  RecordRecommendationImpressionsRequest,
} from '../models/recommendation.model';

@Injectable({
  providedIn: 'root',
})
export class RecommendationsService {
  private readonly http = inject(HttpClient);

  generateRecommendations(
    request: GenerateRecommendationsRequest = {},
  ): Observable<RecommendedEventsResponse> {
    let params = new HttpParams().set('pageSize', request.pageSize ?? 10);

    if (request.mood) {
      params = params.set('mood', request.mood);
    }

    if (request.previousBatchId) {
      params = params.set('previousBatchId', request.previousBatchId);
    }

    return this.http.post<RecommendedEventsResponse>(
      `${environment.apiBaseUrl}/recommendations`,
      {},
      { params },
    );
  }

  recordImpressions(request: RecordRecommendationImpressionsRequest): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/recommendations/impressions`, request);
  }
}
