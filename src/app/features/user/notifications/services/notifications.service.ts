import { HttpClient, HttpParams } from '@angular/common/http';

import { inject, Injectable, signal } from '@angular/core';

import { Observable, Subscription } from 'rxjs';

import { environment } from '../../../../../environments/environment';

import { AuthService } from '../../../auth/services/auth.service';

import { PaginatedResult } from '../../../../shared/models/paginated-result.model';

import { NotificationResponse } from '../models/notification.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationsService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly http = inject(HttpClient);

  private readonly authService = inject(AuthService);

  // ========================================
  // SHARED STATE
  // ========================================

  readonly unreadCount = signal(0);

  // ========================================
  // UNREAD COUNT REQUEST STATE
  // ========================================

  private countRequestId = 0;

  private countRequest?: Subscription;

  private countUserId: number | null = null;

  private countSessionVersion: number | null = null;

  // ========================================
  // GET NOTIFICATIONS
  // ========================================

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

  // ========================================
  // LOAD UNREAD COUNT
  // ========================================

  loadUnreadCount(): void {
    const userId = this.authService.getUserId();

    const sessionVersion = this.authService.getSessionVersion();

    const requestId = ++this.countRequestId;

    this.countRequest?.unsubscribe();

    this.countRequest = undefined;

    // Clear the previous account's count.
    if (userId !== this.countUserId || sessionVersion !== this.countSessionVersion) {
      this.unreadCount.set(0);

      this.countUserId = userId;

      this.countSessionVersion = sessionVersion;
    }

    if (userId === null) {
      return;
    }

    const isCurrent = (): boolean =>
      requestId === this.countRequestId &&
      this.authService.getUserId() === userId &&
      this.authService.getSessionVersion() === sessionVersion;

    this.countRequest = this.http
      .get<number>(`${environment.apiBaseUrl}/notifications/unread-count`)
      .subscribe({
        next: (count) => {
          if (!isCurrent()) {
            return;
          }

          this.unreadCount.set(Math.max(0, count));
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load notification count:', error);
        },
      });
  }

  // ========================================
  // MARK ONE AS READ
  // ========================================

  markAsRead(id: number): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/notifications/${id}/read`, {});
  }

  // ========================================
  // MARK ALL AS READ
  // ========================================

  markAllAsRead(): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/notifications/read-all`, {});
  }
}
