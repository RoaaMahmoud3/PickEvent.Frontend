import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../auth/services/auth.service';

import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { NotificationItemComponent } from '../../components/notification-item/notification-item.component';
import { NotificationResponse } from '../../models/notification.model';
import { NotificationsService } from '../../services/notifications.service';

// ========================================
// CACHE MODEL
// ========================================

interface NotificationsPageState {
  userId: number;
  sessionVersion: number;

  notifications: NotificationResponse[];

  currentPage: number;
  requestedPage: number;
  totalPages: number;

  resultsCurrent: boolean;
  savedAt: number;
}

// ========================================
// SESSION CACHE
// ========================================

// In-memory cache only; no authentication tokens stored.
let cachedNotificationsPage: NotificationsPageState | null = null;

const NOTIFICATIONS_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [NotificationItemComponent, PaginationComponent, SkeletonComponent, ErrorStateComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.css',
})
export class NotificationsPageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly notificationsService = inject(NotificationsService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();
  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private requestId = 0;
  private requestedPage = 1;
  private resultsCurrent = false;

  private readonly updatingNotificationIds = new Set<number>();
  private isMarkingAllAsRead = false;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly notifications = signal<NotificationResponse[]>([]);

  readonly currentPage = signal(1);
  readonly totalPages = signal(1);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly pageSize = 20;
  readonly notificationCount = this.notificationsService.unreadCount;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.notificationsService.loadUnreadCount();

    if (this.restorePreviousState()) {
      this.loadNotifications(this.requestedPage);
      return;
    }

    this.loadNotifications(1);
  }

  ngOnDestroy(): void {
    this.saveCurrentState();

    this.requestId++;
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // CACHE
  // ========================================

  private restorePreviousState(): boolean {
    const cached = cachedNotificationsPage;

    if (!cached) {
      return false;
    }

    const expired = Date.now() - cached.savedAt > NOTIFICATIONS_CACHE_DURATION;

    const validSession =
      this.isSameSession() &&
      cached.userId === this.pageUserId &&
      cached.sessionVersion === this.pageSessionVersion;

    if (!validSession || expired) {
      cachedNotificationsPage = null;
      return false;
    }

    this.currentPage.set(cached.currentPage);
    this.totalPages.set(cached.totalPages);

    this.requestedPage = cached.requestedPage;
    this.resultsCurrent = cached.resultsCurrent;

    if (cached.resultsCurrent) {
      this.notifications.set([...cached.notifications]);
      this.isLoading.set(false);
    } else {
      this.notifications.set([]);
      this.isLoading.set(true);
    }

    this.errorMessage.set(null);

    return true;
  }

  private saveCurrentState(): void {
    if (!this.isSameSession() || this.pageUserId === null) {
      return;
    }

    cachedNotificationsPage = {
      userId: this.pageUserId,
      sessionVersion: this.pageSessionVersion,

      notifications: this.resultsCurrent ? [...this.notifications()] : [],

      currentPage: this.currentPage(),
      requestedPage: this.requestedPage,
      totalPages: this.totalPages(),

      resultsCurrent: this.resultsCurrent,
      savedAt: Date.now(),
    };
  }

  // ========================================
  // LOAD NOTIFICATIONS
  // ========================================

  loadNotifications(pageNumber: number = this.currentPage()): void {
    if (!this.isSameSession() || !Number.isInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    const sameDisplayedPage = this.resultsCurrent && this.currentPage() === pageNumber;

    this.requestedPage = pageNumber;
    this.errorMessage.set(null);

    // Keep the current page visible during background refresh.
    if (!sameDisplayedPage) {
      this.resultsCurrent = false;
      this.notifications.set([]);
    }

    this.isLoading.set(!sameDisplayedPage);

    const activeRequest = ++this.requestId;

    this.notificationsService
      .getNotifications(pageNumber, this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (activeRequest !== this.requestId || !this.isSameSession()) {
            return;
          }

          this.notifications.set(response.data);

          this.currentPage.set(response.currentPage);
          this.totalPages.set(response.totalPages);

          this.requestedPage = response.currentPage;
          this.resultsCurrent = true;

          this.isLoading.set(false);
          this.errorMessage.set(null);

          this.saveCurrentState();
        },

        error: (error) => {
          if (activeRequest !== this.requestId || !this.isSameSession()) {
            return;
          }

          console.error('Failed to load notifications:', error);

          this.isLoading.set(false);

          // Preserve restored content after a failed refresh.
          if (!sameDisplayedPage) {
            this.resultsCurrent = false;

            this.errorMessage.set('Could not load your notifications. Please try again.');
          }

          this.saveCurrentState();
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadNotifications(this.requestedPage);
  }

  // ========================================
  // MARK ONE AS READ
  // ========================================

  markAsRead(id: number): void {
    if (!this.isSameSession() || this.isMarkingAllAsRead || this.updatingNotificationIds.has(id)) {
      return;
    }

    const notification = this.notifications().find((item) => item.id === id);

    if (!notification || notification.isRead) {
      return;
    }

    this.updatingNotificationIds.add(id);

    // Keep this request alive when navigation happens.
    this.notificationsService.markAsRead(id).subscribe({
      next: () => {
        this.updatingNotificationIds.delete(id);

        if (!this.isSameSession()) {
          return;
        }

        if (!this.destroyRef.destroyed) {
          this.notifications.update((items) =>
            items.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
          );

          this.saveCurrentState();
        }

        this.notificationsService.loadUnreadCount();
      },

      error: (error) => {
        this.updatingNotificationIds.delete(id);

        console.error('Failed to mark notification as read:', error);
      },
    });
  }

  // ========================================
  // MARK ALL AS READ
  // ========================================

  markAllAsRead(): void {
    if (!this.isSameSession() || this.notificationCount() === 0 || this.isMarkingAllAsRead) {
      return;
    }

    this.isMarkingAllAsRead = true;

    this.notificationsService.markAllAsRead().subscribe({
      next: () => {
        this.isMarkingAllAsRead = false;

        if (!this.isSameSession()) {
          return;
        }

        if (!this.destroyRef.destroyed) {
          this.notifications.update((items) =>
            items.map((item) => ({
              ...item,
              isRead: true,
            })),
          );

          this.saveCurrentState();
        }

        this.notificationsService.loadUnreadCount();
      },

      error: (error) => {
        this.isMarkingAllAsRead = false;

        console.error('Failed to mark all notifications as read:', error);
      },
    });
  }

  // ========================================
  // OPEN NOTIFICATION
  // ========================================

  openNotification(notification: NotificationResponse): void {
    if (!this.isSameSession()) {
      return;
    }

    if (!notification.isRead) {
      this.markAsRead(notification.id);
    }

    if (notification.relatedEntityType === 'Booking' && notification.relatedEntityId) {
      void this.router.navigate(['/bookings', notification.relatedEntityId]);

      return;
    }

    if (notification.type === 'SessionChanged') {
      void this.router.navigate(['/bookings']);
    }
  }

  // ========================================
  // PAGINATION
  // ========================================

  onPageChange(page: number): void {
    if (!Number.isInteger(page) || page < 1 || page > this.totalPages()) {
      return;
    }

    if (this.resultsCurrent && page === this.currentPage()) {
      return;
    }

    this.loadNotifications(page);
  }
}
