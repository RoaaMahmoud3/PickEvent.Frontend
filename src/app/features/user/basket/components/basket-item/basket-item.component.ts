import { Component, computed, inject, input, output } from '@angular/core';

import { LucideTrash2 } from '@lucide/angular';

import { BasketItemResponse } from '../../models/basket.model';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { CalendarDateService } from '../../../calendar/services/calendar-date.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-basket-item',
  standalone: true,
  imports: [LucideTrash2],
  templateUrl: './basket-item.component.html',
  styleUrl: './basket-item.component.css',
})
export class BasketItemComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  private readonly calendarDate = inject(CalendarDateService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly item = input.required<BasketItemResponse>();

  readonly disabled = input(false);

  readonly remove = output<string>();

  readonly quantityChange = output<number>();

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // LOCALIZED DISPLAY
  // ========================================

  readonly displayTitle = computed(() => {
    const event = this.item().event;

    return event.displayTitle?.trim() || event.title;
  });

  readonly displayPackageName = computed(() => {
    const ticketPackage = this.item().ticketPackage;

    return ticketPackage?.displayName?.trim() || ticketPackage?.name || '';
  });

  readonly displayAvailabilityMessage = computed(() => {
    const item = this.item();

    return (
      item.displayAvailabilityMessage?.trim() ||
      item.availabilityMessage?.trim() ||
      this.translation.t('basket.itemUnavailable')
    );
  });

  readonly displayUnitPrice = computed(() =>
    this.localeFormat.formatCurrency(this.item().unitPrice, 'EGP'),
  );

  readonly displayTotalPrice = computed(() =>
    this.localeFormat.formatCurrency(this.item().totalPrice, 'EGP'),
  );

  readonly displaySessionDate = computed(() => {
    const value = this.item().session?.startDateTime;

    const parsed = this.calendarDate.parse(value ?? null);

    return parsed
      ? this.localeFormat.formatDateKey(parsed.dateKey, {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : this.translation.t('format.dateUnavailable');
  });

  readonly displayStartTime = computed(() =>
    this.formatSessionTime(this.item().session?.startDateTime ?? null),
  );

  readonly displayEndTime = computed(() =>
    this.formatSessionTime(this.item().session?.endDateTime ?? null),
  );

  private formatSessionTime(value: string | null): string {
    const parsed = this.calendarDate.parse(value);

    return parsed ? this.localeFormat.formatTime(parsed.timestamp) : '';
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  onRemove(): void {
    if (this.disabled()) {
      return;
    }

    this.remove.emit(this.item().itemId);
  }

  // ========================================
  // QUANTITY CONTROLS
  // ========================================

  increaseQuantity(): void {
    const item = this.item();

    if (this.disabled() || !item.isAvailable || item.quantity >= item.maximumQuantity) {
      return;
    }

    this.quantityChange.emit(item.quantity + 1);
  }

  decreaseQuantity(): void {
    const item = this.item();

    if (this.disabled() || !item.isAvailable || item.quantity <= item.minimumQuantity) {
      return;
    }

    this.quantityChange.emit(item.quantity - 1);
  }
}
