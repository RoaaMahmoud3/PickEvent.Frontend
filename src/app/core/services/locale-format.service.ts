import { inject, Injectable } from '@angular/core';

import { LanguageService } from './language.service';
import { TranslationService } from './translation.service';

@Injectable({
  providedIn: 'root',
})
export class LocaleFormatService {
  private readonly languageService = inject(LanguageService);

  private readonly translation = inject(TranslationService);

  private readonly timeZone = 'Africa/Cairo';

  // ========================================
  // NUMBER FORMATTING
  // ========================================

  formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
    if (!Number.isFinite(value)) {
      return this.translation.t('common.notAvailable');
    }

    return new Intl.NumberFormat(this.languageService.locale(), options).format(value);
  }

  // ========================================
  // CURRENCY FORMATTING
  // ========================================

  formatCurrency(value: number, currency: string): string {
    if (!Number.isFinite(value)) {
      return this.translation.t('common.notAvailable');
    }

    const currencyCode = currency.trim().toUpperCase();

    // Keep the stored currency code unchanged.
    // Localize its display label only.
    if (currencyCode === 'EGP') {
      const formattedValue = this.formatNumber(value, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });

      const currencyLabel = this.languageService.isArabic() ? 'ج.م' : 'EGP';

      return `${formattedValue}\u00A0${currencyLabel}`;
    }

    // Preserve the actual currency for any historical
    // or unexpected records instead of relabeling their prices.
    try {
      return new Intl.NumberFormat(this.languageService.locale(), {
        style: 'currency',
        currency: currencyCode,
        currencyDisplay: this.languageService.isArabic() ? 'symbol' : 'code',
        minimumFractionDigits: 0,
      }).format(value);
    } catch {
      return `${this.formatNumber(value)} ${currencyCode}`.trim();
    }
  }

  // ========================================
  // DATE FORMATTING
  // ========================================

  formatDate(
    timestamp: number,
    options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    },
  ): string {
    if (!this.isValidTimestamp(timestamp)) {
      return this.translation.t('format.dateUnavailable');
    }

    return new Intl.DateTimeFormat(this.languageService.locale(), {
      ...options,
      timeZone: this.timeZone,
    }).format(timestamp);
  }

  // ========================================
  // TIME FORMATTING
  // ========================================

  formatTime(
    timestamp: number,
    options: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    },
  ): string {
    if (!this.isValidTimestamp(timestamp)) {
      return this.translation.t('common.notAvailable');
    }

    return new Intl.DateTimeFormat(this.languageService.locale(), {
      ...options,
      timeZone: this.timeZone,
    }).format(timestamp);
  }

  // ========================================
  // DATE KEY FORMATTING
  // ========================================

  formatDateKey(
    dateKey: string,
    options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    },
  ): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return this.translation.t('format.dateUnavailable');
    }

    const date = new Date(`${dateKey}T12:00:00Z`);

    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateKey) {
      return this.translation.t('format.dateUnavailable');
    }

    return new Intl.DateTimeFormat(this.languageService.locale(), {
      ...options,
      timeZone: 'UTC',
    }).format(date);
  }

  // ========================================
  // DATE VALIDATION
  // ========================================

  private isValidTimestamp(timestamp: number): boolean {
    return Number.isFinite(timestamp) && Number.isFinite(new Date(timestamp).getTime());
  }
}
