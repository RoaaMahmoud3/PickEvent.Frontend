import { Component, computed, inject, input, output } from '@angular/core';

import {
  LucideBell,
  LucideCircleCheckBig,
  LucideClock3,
  LucideTicketCheck,
  LucideTriangleAlert,
} from '@lucide/angular';

import { NotificationResponse } from '../../models/notification.model';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

@Component({
  selector: 'app-notification-item',
  standalone: true,
  imports: [LucideBell, LucideCircleCheckBig, LucideClock3, LucideTicketCheck, LucideTriangleAlert],
  templateUrl: './notification-item.component.html',
  styleUrl: './notification-item.component.css',
})
export class NotificationItemComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS
  // ========================================

  readonly notification = input.required<NotificationResponse>();

  readonly isMarkingRead = input(false);

  readonly disabled = input(false);

  // ========================================
  // OUTPUTS
  // ========================================

  readonly markRead = output<number>();

  readonly notificationClick = output<NotificationResponse>();

  // ========================================
  // LOCALIZED DISPLAY
  // ========================================

  readonly displayTitle = computed(() => {
    const notification = this.notification();

    return notification.displayTitle?.trim() || notification.title;
  });

  readonly displayMessage = computed(() => {
    const notification = this.notification();

    return notification.displayMessage?.trim() || notification.message;
  });

  readonly displayCreatedAt = computed(() => {
    const value = this.notification().createdAt;

    if (!value) {
      return this.translation.t('format.dateUnavailable');
    }

    // Notification creation timestamps are
    // treated as UTC when no offset is present.
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`;

    const timestamp = Date.parse(normalized);

    if (!Number.isFinite(timestamp)) {
      return this.translation.t('format.dateUnavailable');
    }

    const date = this.localeFormat.formatDate(timestamp, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const time = this.localeFormat.formatTime(timestamp);

    return `${date} • ${time}`;
  });

  // ========================================
  // MARK AS READ
  // ========================================

  onMarkRead(event: Event): void {
    event.stopPropagation();

    if (this.disabled() || this.isMarkingRead() || this.notification().isRead) {
      return;
    }

    this.markRead.emit(this.notification().id);
  }

  // ========================================
  // OPEN NOTIFICATION
  // ========================================

  onNotificationClick(): void {
    if (this.disabled()) {
      return;
    }

    this.notificationClick.emit(this.notification());
  }

  onNotificationKeydown(event: KeyboardEvent): void {
    // Do not intercept keyboard events
    // from the nested Mark as Read button.
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      this.onNotificationClick();
    }
  }
}
