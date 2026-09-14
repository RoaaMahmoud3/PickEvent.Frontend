import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { NotificationItemComponent } from '../../components/notification-item/notification-item.component';
import { NotificationResponse } from '../../models/notification.model';
import { NotificationsService } from '../../services/notifications.service';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [NotificationItemComponent, PaginationComponent],
  templateUrl: './notifications-page.component.html',
  styleUrl: './notifications-page.component.css',
})
export class NotificationsPageComponent implements OnInit {
  private readonly notificationsService = inject(NotificationsService);
  private readonly router = inject(Router);
  notifications = signal<NotificationResponse[]>([]);
  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 20;

  notificationCount = this.notificationsService.unreadCount;

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.notificationsService
      .getNotifications(this.currentPage(), this.pageSize)
      .subscribe({
        next: (response) => {
          this.notifications.set(response.data);
          this.totalPages.set(response.totalPages);
        },
        error: (error) => {
          console.error('Failed to load notifications', error);
        },
      });
  }

  markAsRead(id: number): void {
    this.notificationsService.markAsRead(id).subscribe({
      next: () => {
        this.notifications.update((items) =>
          items.map((item) =>
            item.id === id ? { ...item, isRead: true } : item,
          ),
        );

        this.notificationCount.update((count) =>
          Math.max(0, count - 1),
        );
      },
      error: (error) => {
        console.error('Failed to mark notification as read', error);
      },
    });
  }

  markAllAsRead(): void {
    if (this.notificationCount() === 0) return;

    this.notificationsService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.update((items) =>
          items.map((item) => ({ ...item, isRead: true })),
        );

        this.notificationCount.set(0);
      },
      error: (error) => {
        console.error('Failed to mark all notifications as read', error);
      },
    });
  }

  openNotification(notification: NotificationResponse): void {
  if (!notification.isRead) {
    this.markAsRead(notification.id);
  }

  if (
    notification.relatedEntityType === 'Booking' &&
    notification.relatedEntityId
  ) {
    this.router.navigate(['/bookings', notification.relatedEntityId]);
    return;
  }

  if (notification.type === 'SessionChanged') {
    this.router.navigate(['/bookings']);
  }
}
  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadNotifications();
  }
}