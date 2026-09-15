import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
  LucideBell,
  LucideCircleCheckBig,
  LucideClock3,
  LucideTicketCheck,
  LucideTriangleAlert,
} from '@lucide/angular';

import { NotificationResponse } from '../../models/notification.model';

@Component({
  selector: 'app-notification-item',
  standalone: true,
  imports: [
    DatePipe,
    LucideBell,
    LucideCircleCheckBig,
    LucideClock3,
    LucideTicketCheck,
    LucideTriangleAlert,
  ],
  templateUrl: './notification-item.component.html',
  styleUrl: './notification-item.component.css',
})
export class NotificationItemComponent {
  readonly notification = input.required<NotificationResponse>();

  readonly markRead = output<number>();
  readonly notificationClick = output<NotificationResponse>();

  onMarkRead(event: Event): void {
    event.stopPropagation();

    if (!this.notification().isRead) {
      this.markRead.emit(this.notification().id);
    }
  }

  onNotificationClick(): void {
    this.notificationClick.emit(this.notification());
  }
}
