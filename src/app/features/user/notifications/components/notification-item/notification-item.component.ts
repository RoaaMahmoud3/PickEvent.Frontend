import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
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
  @Input({ required: true }) notification!: NotificationResponse;

  @Output() markRead = new EventEmitter<number>();
  @Output() notificationClick = new EventEmitter<NotificationResponse>();

  onMarkRead(event: Event): void {
    event.stopPropagation();

    if (!this.notification.isRead) {
      this.markRead.emit(this.notification.id);
    }
  }

  onNotificationClick(): void {
    this.notificationClick.emit(this.notification);
  }
}