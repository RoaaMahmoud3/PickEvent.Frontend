import {
  Component,
  computed,
  DestroyRef,
  effect,
  OnDestroy,
  OnInit,
  inject,
  signal,
  untracked,
} from '@angular/core';

import { Router } from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Subscription } from 'rxjs';

import { AuthService } from '../../../../auth/services/auth.service';

import { LanguageService, type Language } from '../../../../../core/services/language.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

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

  language: Language | null;

  notifications: NotificationResponse[];

  currentPage: number;
  requestedPage: number;
  totalPages: number;

  resultsCurrent: boolean;

  savedAt: number;
}

// ========================================
// SESSION-AWARE CACHE
// ========================================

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

  private readonly languageService = inject(LanguageService);

  private readonly feedback = inject(UiFeedbackService);

  readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private initialized = false;

  private destroyed = false;

  // ========================================
  // REQUEST STATE
  // ========================================

  private requestId = 0;

  private notificationsRequest?: Subscription;

  private requestedPage = 1;

  private resultsCurrent = false;

  private requestedLanguageVersion: number | null = null;

  private loadedLanguage: Language | null = null;

  private reloadPending = false;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly notifications = signal<NotificationResponse[]>([]);

  readonly currentPage = signal(1);

  readonly totalPages = signal(1);

  readonly pageSize = 20;

  readonly notificationCount = this.notificationsService.unreadCount;

  // ========================================
  // LOADING AND ERROR STATE
  // ========================================

  readonly isLoading = signal(true);

  readonly hasError = signal(false);

  readonly isRefreshing = signal(false);

  private readonly loadedLanguageVersion = signal<number | null>(null);

  readonly isLanguageCurrent = computed(
    () => this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  // ========================================
  // MUTATION STATE
  // ========================================

  readonly updatingNotificationIds = signal<ReadonlySet<number>>(new Set<number>());

  readonly isMarkingAllAsRead = signal(false);

  readonly hasPendingMutations = computed(
    () => this.isMarkingAllAsRead() || this.updatingNotificationIds().size > 0,
  );

  readonly controlsDisabled = computed(
    () =>
      this.isLoading() || this.hasError() || !this.isLanguageCurrent() || this.isMarkingAllAsRead(),
  );

  readonly canMarkAllAsRead = computed(
    () => !this.controlsDisabled() && !this.hasPendingMutations() && this.notificationCount() > 0,
  );

  // ========================================
  // LANGUAGE EFFECT
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (
          !this.initialized ||
          this.destroyed ||
          !this.isSameSession() ||
          version === this.requestedLanguageVersion
        ) {
          return;
        }

        // Preserve the requested page.
        // Language changes never repeat PATCH requests.
        this.loadNotifications(this.requestedPage);
      });
    });
  }

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.initialized = true;

    this.notificationsService.loadUnreadCount();

    if (this.restorePreviousState()) {
      this.loadNotifications(this.requestedPage);

      return;
    }

    this.loadNotifications(1);
  }

  ngOnDestroy(): void {
    this.saveCurrentState();

    this.destroyed = true;

    this.cancelNotificationsRequest();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    // This intentionally does not check destroyed.
    // Successful read mutations may finish
    // after navigation, within the same session.

    return (
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  private isActivePage(): boolean {
    return !this.destroyed && this.isSameSession();
  }

  // ========================================
  // CANCEL GET REQUEST
  // ========================================

  private cancelNotificationsRequest(): void {
    this.requestId++;

    this.notificationsRequest?.unsubscribe();

    this.notificationsRequest = undefined;

    this.isRefreshing.set(false);
  }

  // ========================================
  // CACHE RESTORATION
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

    // Restore navigation independently
    // of the cached content language.

    this.currentPage.set(cached.currentPage);

    this.totalPages.set(cached.totalPages);

    this.requestedPage = cached.requestedPage;

    const validContent =
      cached.resultsCurrent &&
      cached.currentPage === cached.requestedPage &&
      cached.language === this.languageService.language();

    this.resultsCurrent = validContent;

    if (validContent) {
      this.notifications.set([...cached.notifications]);

      this.loadedLanguage = cached.language;

      this.loadedLanguageVersion.set(this.languageService.languageVersion());

      // No Skeleton flash for valid cache.
      this.isLoading.set(false);
    } else {
      this.notifications.set([]);

      this.loadedLanguage = null;

      this.loadedLanguageVersion.set(null);

      this.isLoading.set(true);
    }

    this.hasError.set(false);

    return true;
  }

  // ========================================
  // CACHE SAVING
  // ========================================

  private saveCurrentState(): void {
    if (!this.isActivePage() || this.pageUserId === null) {
      return;
    }

    const validContent =
      this.resultsCurrent &&
      this.currentPage() === this.requestedPage &&
      this.loadedLanguage !== null;

    cachedNotificationsPage = {
      userId: this.pageUserId,

      sessionVersion: this.pageSessionVersion,

      language: validContent ? this.loadedLanguage : null,

      notifications: validContent ? [...this.notifications()] : [],

      currentPage: this.currentPage(),

      requestedPage: this.requestedPage,

      totalPages: this.totalPages(),

      resultsCurrent: validContent,

      savedAt: Date.now(),
    };
  }

  // ========================================
  // LOAD NOTIFICATIONS
  // ========================================

  loadNotifications(pageNumber: number = this.currentPage()): void {
    if (!this.isActivePage() || !Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    this.cancelNotificationsRequest();

    const language = this.languageService.language();

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.requestedPage = pageNumber;

    this.hasError.set(false);

    const sameDisplayedPage =
      this.resultsCurrent && this.currentPage() === pageNumber && this.isLanguageCurrent();

    if (!sameDisplayedPage) {
      this.resultsCurrent = false;

      this.notifications.set([]);

      this.loadedLanguage = null;

      this.loadedLanguageVersion.set(null);
    }

    this.isLoading.set(!sameDisplayedPage);

    // Do not load a fresh list while a read
    // mutation is still changing backend state.
    if (this.hasPendingMutations()) {
      this.reloadPending = true;

      return;
    }

    this.reloadPending = false;

    this.isRefreshing.set(sameDisplayedPage);

    const requestId = this.requestId;

    const isCurrent = (): boolean =>
      this.isActivePage() &&
      requestId === this.requestId &&
      languageVersion === this.languageService.languageVersion();

    this.notificationsRequest = this.notificationsService
      .getNotifications(pageNumber, this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          this.notifications.set(response.data);

          this.currentPage.set(response.currentPage);

          this.totalPages.set(Math.max(1, response.totalPages));

          this.requestedPage = response.currentPage;

          this.resultsCurrent = true;

          this.loadedLanguage = language;

          this.loadedLanguageVersion.set(languageVersion);

          this.isLoading.set(false);

          this.isRefreshing.set(false);

          this.hasError.set(false);

          this.saveCurrentState();
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load notifications:', error);

          this.isLoading.set(false);

          this.isRefreshing.set(false);

          if (!sameDisplayedPage) {
            this.resultsCurrent = false;

            this.hasError.set(true);
          } else {
            this.feedback.error(
              this.translation.t('notifications.refreshError'),
              this.translation.t('nav.notifications'),
            );
          }

          this.saveCurrentState();
        },
      });
  }

  // ========================================
  // RETRY
  // ========================================

  retryLoad(): void {
    if (this.isLoading() || this.hasPendingMutations() || !this.isActivePage()) {
      return;
    }

    this.loadNotifications(this.requestedPage);
  }

  // ========================================
  // MUTATION TRACKING
  // ========================================

  private startUpdating(id: number): void {
    this.updatingNotificationIds.update((ids) => {
      const nextIds = new Set(ids);

      nextIds.add(id);

      return nextIds;
    });
  }

  private finishUpdating(id: number): void {
    this.updatingNotificationIds.update((ids) => {
      const nextIds = new Set(ids);

      nextIds.delete(id);

      return nextIds;
    });
  }

  // ========================================
  // PREPARE READ MUTATION
  // ========================================

  private prepareMutation(): void {
    // A GET started before a PATCH could
    // otherwise overwrite the new read state.

    if (this.isRefreshing()) {
      this.reloadPending = true;
    }

    this.cancelNotificationsRequest();
  }

  // ========================================
  // FINISH MUTATION
  // ========================================

  private finishMutation(): void {
    if (!this.isSameSession()) {
      return;
    }

    // Update the Navbar even if the user has
    // navigated away from Notifications.

    this.notificationsService.loadUnreadCount();

    if (!this.isActivePage() || this.hasPendingMutations()) {
      return;
    }

    const languageChanged =
      this.requestedLanguageVersion !== this.languageService.languageVersion();

    if (this.reloadPending || languageChanged || !this.isLanguageCurrent()) {
      this.loadNotifications(this.requestedPage);
    } else {
      this.saveCurrentState();
    }
  }

  // ========================================
  // UPDATE CACHED READ STATE
  // ========================================

  private updateCachedReadState(notificationId?: number): void {
    const cached = cachedNotificationsPage;

    if (
      !cached ||
      !this.isSameSession() ||
      cached.userId !== this.pageUserId ||
      cached.sessionVersion !== this.pageSessionVersion
    ) {
      return;
    }

    cachedNotificationsPage = {
      ...cached,

      notifications: cached.notifications.map((item) =>
        notificationId === undefined || item.id === notificationId
          ? {
              ...item,
              isRead: true,
            }
          : item,
      ),
    };
  }

  // ========================================
  // MARK ONE AS READ
  // ========================================

  markAsRead(id: number): void {
    if (!this.isActivePage() || this.controlsDisabled() || this.updatingNotificationIds().has(id)) {
      return;
    }

    const notification = this.notifications().find((item) => item.id === id);

    if (!notification || notification.isRead) {
      return;
    }

    this.prepareMutation();

    this.startUpdating(id);

    // Keep the PATCH request alive during
    // language changes and navigation.

    this.notificationsService.markAsRead(id).subscribe({
      next: () => {
        this.finishUpdating(id);

        if (!this.isSameSession()) {
          return;
        }

        this.updateCachedReadState(id);

        if (this.isActivePage()) {
          this.notifications.update((items) =>
            items.map((item) =>
              item.id === id
                ? {
                    ...item,
                    isRead: true,
                  }
                : item,
            ),
          );
        }

        this.finishMutation();
      },

      error: (error) => {
        this.finishUpdating(id);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to mark notification as read:', error);

        if (this.isActivePage()) {
          this.feedback.error(
            this.translation.t('notifications.markReadError'),
            this.translation.t('nav.notifications'),
          );
        }

        this.finishMutation();
      },
    });
  }

  // ========================================
  // MARK ALL AS READ
  // ========================================

  markAllAsRead(): void {
    if (!this.isActivePage() || !this.canMarkAllAsRead()) {
      return;
    }

    this.prepareMutation();

    this.isMarkingAllAsRead.set(true);

    this.notificationsService.markAllAsRead().subscribe({
      next: () => {
        this.isMarkingAllAsRead.set(false);

        if (!this.isSameSession()) {
          return;
        }

        this.updateCachedReadState();

        if (this.isActivePage()) {
          this.notifications.update((items) =>
            items.map((item) => ({
              ...item,
              isRead: true,
            })),
          );
        }

        // Refresh the list to account for
        // notifications created concurrently.

        this.reloadPending = true;

        this.finishMutation();
      },

      error: (error) => {
        this.isMarkingAllAsRead.set(false);

        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to mark all notifications as read:', error);

        if (this.isActivePage()) {
          this.feedback.error(
            this.translation.t('notifications.markAllReadError'),
            this.translation.t('nav.notifications'),
          );
        }

        this.finishMutation();
      },
    });
  }

  // ========================================
  // OPEN NOTIFICATION
  // ========================================

  openNotification(notification: NotificationResponse): void {
    if (!this.isActivePage() || this.controlsDisabled()) {
      return;
    }

    if (!notification.isRead) {
      this.markAsRead(notification.id);
    }

    // Preserve raw navigation identifiers.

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
    if (
      !this.isActivePage() ||
      this.hasPendingMutations() ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > this.totalPages()
    ) {
      return;
    }

    if (this.resultsCurrent && page === this.currentPage()) {
      return;
    }

    this.loadNotifications(page);
  }
}
