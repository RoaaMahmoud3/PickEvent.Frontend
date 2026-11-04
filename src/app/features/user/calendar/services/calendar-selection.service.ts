import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '../../../auth/services/auth.service';

export interface SavedCalendarItem {
  bookingId: number;
  bookingItemId: number;
}

@Injectable({ providedIn: 'root' })
export class CalendarSelectionService {
  private readonly auth = inject(AuthService);

  private currentUserId: number | null = null;

  readonly selectedItems = signal<SavedCalendarItem[]>([]);

  constructor() {
    this.refresh();
  }

  private get storageKey(): string | null {
    const userId = this.auth.getUserId();

    return userId === null ? null : `pickevent-my-calendar-2026-user-${userId}`;
  }

  refresh(): void {
    this.currentUserId = this.auth.getUserId();

    const key = this.storageKey;

    if (!key) {
      this.selectedItems.set([]);
      return;
    }

    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];

      if (!Array.isArray(parsed)) {
        this.selectedItems.set([]);
        return;
      }

      const valid: SavedCalendarItem[] = [];

      for (const item of parsed) {
        if (
          typeof item !== 'object' ||
          item === null ||
          !Number.isInteger(item.bookingId) ||
          !Number.isInteger(item.bookingItemId) ||
          item.bookingId <= 0 ||
          item.bookingItemId <= 0
        ) {
          continue;
        }

        if (
          valid.some(
            (saved) =>
              saved.bookingId === item.bookingId && saved.bookingItemId === item.bookingItemId,
          )
        ) {
          continue;
        }

        valid.push({
          bookingId: item.bookingId,
          bookingItemId: item.bookingItemId,
        });
      }

      this.selectedItems.set(valid);
    } catch {
      this.selectedItems.set([]);
    }
  }

  private ensureUser(): void {
    if (this.currentUserId !== this.auth.getUserId()) {
      this.refresh();
    }
  }

  isSaved(bookingId: number, bookingItemId: number): boolean {
    this.ensureUser();

    return this.selectedItems().some(
      (item) => item.bookingId === bookingId && item.bookingItemId === bookingItemId,
    );
  }

  add(bookingId: number, bookingItemId: number): boolean {
    this.ensureUser();

    if (this.isSaved(bookingId, bookingItemId)) {
      return true;
    }

    return this.save([...this.selectedItems(), { bookingId, bookingItemId }]);
  }

  remove(bookingId: number, bookingItemId: number): boolean {
    this.ensureUser();

    return this.save(
      this.selectedItems().filter(
        (item) => item.bookingId !== bookingId || item.bookingItemId !== bookingItemId,
      ),
    );
  }

  private save(items: SavedCalendarItem[]): boolean {
    const key = this.storageKey;

    if (!key) return false;

    try {
      localStorage.setItem(key, JSON.stringify(items));
      this.selectedItems.set(items);
      return true;
    } catch {
      return false;
    }
  }
}
