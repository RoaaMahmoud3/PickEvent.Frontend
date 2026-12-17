import { inject, Injectable } from '@angular/core';

import { AuthService, type AuthSessionContext } from '../../../auth/services/auth.service';
import { BasketService } from '../../basket/services/basket.service';
import type { BookingDetailsResponse } from '../../booking/models/booking.model';

import { getPlannerSelectionKey } from '../constants/day-planner.constants';
import { DayPlannerStateService } from './day-planner-state.service';

// ========================================
// CHECKOUT SNAPSHOT
// ========================================

export interface PlannerCheckoutSnapshot {
  signature: string;
  itemKeys: string[];
}

interface PendingPlannerCheckout extends PlannerCheckoutSnapshot {
  bookingId: number;
  createdAt: number;
}

@Injectable({
  providedIn: 'root',
})
export class DayPlannerCheckoutService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly authService = inject(AuthService);
  private readonly basketService = inject(BasketService);
  private readonly state = inject(DayPlannerStateService);

  // ========================================
  // STORAGE CONFIGURATION
  // ========================================

  private readonly storagePrefix = 'pickevent.day-planner.checkout.v1';
  private readonly maxPendingCheckouts = 20;
  private readonly retentionMilliseconds = 7 * 24 * 60 * 60 * 1000;

  // ========================================
  // CAPTURE CHECKOUT
  // ========================================

  capture(session: AuthSessionContext): PlannerCheckoutSnapshot | null {
    if (!this.isSameSession(session)) {
      return null;
    }

    this.state.synchronizeSession();

    if (!this.state.hasDraft() || this.state.busy()) {
      return null;
    }

    const basket = this.basketService.basket();

    if (!basket) {
      return null;
    }

    const itemKeys = this.state
      .draft()
      .filter((selection) =>
        basket.items.some(
          (item) =>
            item.event.id === selection.eventId &&
            (item.session?.id ?? null) === selection.sessionId &&
            (item.ticketPackage?.id ?? null) === selection.ticketPackageId &&
            item.quantity >= selection.quantity,
        ),
      )
      .map(getPlannerSelectionKey);

    if (!itemKeys.length) {
      return null;
    }

    return {
      signature: this.getDraftSignature(),
      itemKeys,
    };
  }

  // ========================================
  // REGISTER BOOKING
  // ========================================

  register(
    bookingId: number,
    snapshot: PlannerCheckoutSnapshot | null,
    session: AuthSessionContext,
  ): void {
    const userId = session.userId;

    if (!snapshot || userId === null || !this.isSameSession(session)) {
      return;
    }

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      return;
    }

    const records = this.readRecords(userId).filter((record) => record.bookingId !== bookingId);

    records.push({
      bookingId,
      signature: snapshot.signature,
      itemKeys: [...snapshot.itemKeys],
      createdAt: Date.now(),
    });

    this.writeRecords(userId, records.slice(-this.maxPendingCheckouts));
  }

  hasPendingBooking(bookingId: number, session: AuthSessionContext): boolean {
    const userId = session.userId;

    if (userId === null || !this.isSameSession(session)) {
      return false;
    }

    return this.readRecords(userId).some((record) => record.bookingId === bookingId);
  }

  // ========================================
  // RECONCILE CONFIRMED BOOKING
  // ========================================

  reconcile(booking: BookingDetailsResponse, session: AuthSessionContext): void {
    const userId = session.userId;

    if (userId === null || !this.isSameSession(session)) {
      return;
    }

    const records = this.readRecords(userId);
    const pending = records.find((record) => record.bookingId === booking.bookingId);

    if (!pending) {
      return;
    }

    const bookingStatus = booking.status.toLowerCase();
    const paymentStatus = booking.paymentStatus?.toLowerCase();

    // A failed payment may still be retried while the booking is pending.
    // Only terminal booking states discard the checkout association.
    if (bookingStatus === 'expired' || bookingStatus === 'cancelled') {
      this.removeRecord(userId, booking.bookingId);
      return;
    }

    const isConfirmed =
      bookingStatus === 'confirmed' && (booking.totalPrice === 0 || paymentStatus === 'paid');

    if (!isConfirmed) {
      return;
    }

    this.state.synchronizeSession();

    if (this.state.busy()) {
      return;
    }

    // A delayed payment must not modify a different or modified itinerary.
    if (!this.state.hasDraft() || pending.signature !== this.getDraftSignature()) {
      this.removeRecord(userId, booking.bookingId);
      return;
    }

    const checkoutKeys = new Set(pending.itemKeys);
    const bookedEventIds = new Set<number>();

    for (const selection of this.state.draft()) {
      if (!checkoutKeys.has(getPlannerSelectionKey(selection))) {
        continue;
      }

      const bookedQuantity = booking.items
        .filter(
          (item) =>
            item.eventId === selection.eventId &&
            item.eventSessionId === selection.sessionId &&
            item.eventTicketPackageId === selection.ticketPackageId,
        )
        .reduce((total, item) => total + item.quantity, 0);

      if (bookedQuantity >= selection.quantity) {
        bookedEventIds.add(selection.eventId);
      }
    }

    // Consume the checkout association before changing the draft.
    // Reopening the same booking must not remove activities again.
    if (!this.removeRecord(userId, booking.bookingId)) {
      return;
    }

    if (!bookedEventIds.size) {
      return;
    }

    const remaining = this.state
      .draft()
      .filter((selection) => !bookedEventIds.has(selection.eventId));

    if (!remaining.length) {
      this.state.reset();
      return;
    }

    // Preserve remaining activities and their planning settings.
    // Existing state methods invalidate the previous server validation.
    this.state.replaceDraft(remaining);
  }

  // ========================================
  // DRAFT IDENTITY
  // ========================================

  private getDraftSignature(): string {
    const settings = this.state.settings();

    const selections = this.state
      .draft()
      .map((selection) => ({
        eventId: selection.eventId,
        sessionId: selection.sessionId,
        ticketPackageId: selection.ticketPackageId,
        quantity: selection.quantity,
        plannedStart: selection.plannedStart,
        plannedEnd: selection.plannedEnd,
        plannedVisitDurationMinutes: selection.plannedVisitDurationMinutes ?? null,
        isLocked: selection.isLocked,
      }))
      .sort((first, second) => first.eventId - second.eventId);

    // Temporary consent and validation state are intentionally excluded
    // because they are not restored after a payment redirect.
    return JSON.stringify({
      date: settings.date,
      cityId: settings.cityId,
      areaId: settings.areaId,
      startTime: settings.startTime,
      endTime: settings.endTime,
      people: settings.people,
      totalBudget: settings.totalBudget,
      mood: settings.mood,
      preferredCategoryIds: [...settings.preferredCategoryIds].sort(
        (first, second) => first - second,
      ),
      breakMinutes: settings.breakMinutes,
      maxActivities: settings.maxActivities,
      selections,
    });
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(session: AuthSessionContext): boolean {
    return (
      session.userId !== null &&
      session.sessionId !== null &&
      this.authService.isCurrentSession(session)
    );
  }

  // ========================================
  // CHECKOUT STORAGE
  // ========================================

  private getStorageKey(userId: number): string {
    return `${this.storagePrefix}.${userId}`;
  }

  private readRecords(userId: number): PendingPlannerCheckout[] {
    try {
      const raw = localStorage.getItem(this.getStorageKey(userId));

      if (!raw) {
        return [];
      }

      const records: unknown = JSON.parse(raw);

      if (!Array.isArray(records)) {
        return [];
      }

      const cutoff = Date.now() - this.retentionMilliseconds;

      return records.filter(
        (record): record is PendingPlannerCheckout =>
          record !== null &&
          typeof record === 'object' &&
          Number.isSafeInteger(record.bookingId) &&
          record.bookingId > 0 &&
          typeof record.signature === 'string' &&
          record.signature.length > 0 &&
          typeof record.createdAt === 'number' &&
          Number.isFinite(record.createdAt) &&
          record.createdAt >= cutoff &&
          Array.isArray(record.itemKeys) &&
          record.itemKeys.length > 0 &&
          record.itemKeys.every((key: unknown) => typeof key === 'string'),
      );
    } catch {
      // Storage failures must never prevent booking or payment.
      return [];
    }
  }

  private writeRecords(userId: number, records: PendingPlannerCheckout[]): boolean {
    try {
      const key = this.getStorageKey(userId);

      if (!records.length) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(records));
      }

      return true;
    } catch {
      return false;
    }
  }

  private removeRecord(userId: number, bookingId: number): boolean {
    const records = this.readRecords(userId).filter((record) => record.bookingId !== bookingId);

    return this.writeRecords(userId, records);
  }
}
