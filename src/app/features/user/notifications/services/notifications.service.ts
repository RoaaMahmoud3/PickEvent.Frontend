import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { PaginatedResult } from '../../../../shared/models/paginated-result.model';
import { NotificationResponse } from '../models/notification.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationsService {
  private readonly http = inject(HttpClient);

  unreadCount = signal(0);

  getNotifications(
    pageNumber: number = 1,
    pageSize: number = 20,
  ): Observable<PaginatedResult<NotificationResponse>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

    return this.http.get<PaginatedResult<NotificationResponse>>(
      `${environment.apiBaseUrl}/notifications`,
      { params },
    );
  }

  loadUnreadCount(): void {
    this.http.get<number>(`${environment.apiBaseUrl}/notifications/unread-count`).subscribe({
      next: (count) => this.unreadCount.set(count),
      error: (error) => console.error('Failed to load notification count', error),
    });
  }

  markAsRead(id: number): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/notifications/${id}/read`, {});
  }

  markAllAsRead(): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/notifications/read-all`, {});
  }
}
