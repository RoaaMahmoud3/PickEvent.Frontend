import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { UpdateInterestsRequest, UserInterestResponse } from '../models/interest.model';

@Injectable({
  providedIn: 'root',
})
export class InterestsService {
  private readonly http = inject(HttpClient);

  getMyInterests(): Observable<UserInterestResponse[]> {
    return this.http.get<UserInterestResponse[]>(`${environment.apiBaseUrl}/interests`);
  }

  updateInterests(categoryIds: number[]): Observable<UserInterestResponse[]> {
    const payload: UpdateInterestsRequest = { categoryIds };

    return this.http.put<UserInterestResponse[]>(`${environment.apiBaseUrl}/interests`, payload);
  }
}
