import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import {
  ChatConversationDetailsResponse,
  ChatConversationSummaryResponse,
  ChatRequest,
  ChatResponse,
} from '../models/chatbot.model';

@Injectable({
  providedIn: 'root',
})
export class ChatbotService {
  private readonly http = inject(HttpClient);

  sendMessage(request: ChatRequest): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${environment.apiBaseUrl}/chat`, request);
  }

  getConversations(
    pageNumber = 1,
    pageSize = 20,
  ): Observable<PaginatedResult<ChatConversationSummaryResponse>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

    return this.http.get<PaginatedResult<ChatConversationSummaryResponse>>(
      `${environment.apiBaseUrl}/chat/conversations`,
      { params },
    );
  }

  getConversationDetailsById(id: number): Observable<ChatConversationDetailsResponse> {
    return this.http.get<ChatConversationDetailsResponse>(
      `${environment.apiBaseUrl}/chat/conversations/${id}`,
    );
  }
}
