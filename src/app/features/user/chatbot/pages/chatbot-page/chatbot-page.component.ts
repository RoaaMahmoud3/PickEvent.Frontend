import { Location } from '@angular/common';

import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Subscription } from 'rxjs';

import { LucideHistory, LucidePlus, LucideSend, LucideX } from '@lucide/angular';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { LanguageService, type Language } from '../../../../../core/services/language.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { BasketService } from '../../../basket/services/basket.service';

import { BookingDisplayService } from '../../../booking/services/booking-display.service';

import { ChatbotMessageComponent } from '../../components/chatbot-message/chatbot-message.component';

import {
  ChatConversationSummaryResponse,
  ChatResponse,
  SuggestedAction,
} from '../../models/chatbot.model';

import { ChatbotService } from '../../services/chatbot.service';

// ========================================
// CHAT UI MESSAGE
// ========================================

interface ChatUiMessage {
  role: 'user' | 'assistant';

  content: string;

  translationKey?: TranslationKey;

  response?: ChatResponse;

  responseLanguage?: Language;
}

@Component({
  selector: 'app-chatbot-page',
  standalone: true,
  imports: [FormsModule, LucideX, LucideSend, LucideHistory, LucidePlus, ChatbotMessageComponent],
  templateUrl: './chatbot-page.component.html',
  styleUrl: './chatbot-page.component.css',
})
export class ChatbotPageComponent implements OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly location = inject(Location);

  private readonly chatbotService = inject(ChatbotService);

  private readonly basketService = inject(BasketService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly bookingDisplay = inject(BookingDisplayService);

  // ========================================
  // SESSION
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private destroyed = false;

  // ========================================
  // CHAT SCROLLER
  // ========================================

  @ViewChild('messagesContainer')
  private messagesContainer?: ElementRef<HTMLDivElement>;

  private scrollTimer?: ReturnType<typeof setTimeout>;

  // ========================================
  // CONVERSATION STATE
  // ========================================

  messageText = '';

  private conversationId: number | null = null;

  readonly messages = signal<ChatUiMessage[]>([this.createWelcomeMessage()]);

  readonly isSending = signal(false);

  readonly isOpeningConversation = signal(false);

  // ========================================
  // HISTORY STATE
  // ========================================

  private historyPage = 1;

  readonly showHistory = signal(false);

  readonly hasMoreHistory = signal(false);

  readonly isHistoryLoading = signal(false);

  readonly historyError = signal<TranslationKey | null>(null);

  readonly conversations = signal<ChatConversationSummaryResponse[]>([]);

  // ========================================
  // REQUEST STATE
  // ========================================

  private historyVersion = 0;

  private conversationVersion = 0;

  private historyRequest?: Subscription;

  private conversationRequest?: Subscription;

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

  private isActivePage(): boolean {
    return !this.destroyed && this.isSameSession();
  }

  // ========================================
  // WELCOME MESSAGE
  // ========================================

  private createWelcomeMessage(): ChatUiMessage {
    return {
      role: 'assistant',

      content: '',

      translationKey: 'chatbot.welcome',
    };
  }

  messageContent(message: ChatUiMessage): string {
    return message.translationKey ? this.translation.t(message.translationKey) : message.content;
  }

  // ========================================
  // CLOSE ASSISTANT
  // ========================================

  closeAssistant(): void {
    this.location.back();
  }

  // ========================================
  // SEND MESSAGE
  // ========================================

  sendMessage(): void {
    const message = this.messageText.trim();

    if (!this.isActivePage() || !message || this.isSending() || this.isOpeningConversation()) {
      return;
    }

    this.sendChatRequest(message);
  }

  private sendChatRequest(message: string, selectedEventId?: number): void {
    if (
      !this.isActivePage() ||
      !message.trim() ||
      this.isSending() ||
      this.isOpeningConversation()
    ) {
      return;
    }

    this.isSending.set(true);

    const requestLanguage = this.languageService.language();

    const conversationVersion = this.conversationVersion;

    const isSelectedEvent = selectedEventId !== undefined;

    const previousBasketQuantity = this.basketService.basket()?.totalQuantity ?? 0;

    this.messages.update((messages) => [
      ...messages,
      {
        role: 'user',
        content: message,
      },
    ]);

    if (!isSelectedEvent) {
      this.messageText = '';
    }

    this.scrollToBottom();

    // Keep this POST alive after navigation.
    // Normal chat requests may perform backend mutations.

    this.chatbotService
      .sendMessage({
        conversationId: this.conversationId,

        message,

        ...(isSelectedEvent ? { selectedEventId } : {}),
      })
      .subscribe({
        next: (response) => {
          if (!this.isSameSession()) {
            return;
          }

          // Selected event actions are read-only.
          // Normal chat requests may require basket synchronization.

          if (!isSelectedEvent) {
            this.refreshBasket(previousBasketQuantity);
          }

          if (!this.isActivePage() || conversationVersion !== this.conversationVersion) {
            return;
          }

          this.isSending.set(false);

          this.conversationId = response.conversationId;

          this.messages.update((messages) => [
            ...messages,

            {
              role: 'assistant',

              content: response.message,

              response,

              responseLanguage: requestLanguage,
            },
          ]);

          this.scrollToBottom();
        },

        error: (error) => {
          if (!this.isActivePage() || conversationVersion !== this.conversationVersion) {
            return;
          }

          console.error('Failed to send chat message:', error);

          this.isSending.set(false);

          const errorCode = error?.error?.title;

          const errorKey: TranslationKey =
            errorCode === 'Chat.InvalidEventReference' || errorCode === 'Chat.EventNotFound'
              ? 'chatbot.invalidEventReference'
              : 'chatbot.sendError';

          this.messages.update((messages) => [
            ...messages,

            {
              role: 'assistant',

              content: '',

              translationKey: errorKey,
            },
          ]);

          this.scrollToBottom();
        },
      });
  }

  // ========================================
  // BASKET SYNCHRONIZATION
  // ========================================

  private refreshBasket(previousQuantity: number): void {
    if (!this.isSameSession()) {
      return;
    }

    this.basketService.getBasket().subscribe({
      next: (basket) => {
        if (!this.isSameSession()) {
          return;
        }

        if (this.isActivePage() && basket.totalQuantity > previousQuantity) {
          this.feedback.success(
            this.translation.t('chatbot.basketAdded'),

            this.translation.t('nav.basket'),
          );
        }
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to refresh basket:', error);
      },
    });
  }

  // ========================================
  // SUGGESTED ACTIONS
  // ========================================

  sendSuggestedAction(action: SuggestedAction): void {
    if (
      !this.isActivePage() ||
      this.isSending() ||
      this.isOpeningConversation() ||
      this.conversationId === null ||
      action.type !== 'ViewEvent' ||
      action.eventId === null ||
      !Number.isSafeInteger(action.eventId) ||
      action.eventId <= 0
    ) {
      return;
    }

    // The translated label is displayed in the conversation.
    // The backend resolves the event using its trusted identity.

    const message = this.translation.t('chatbot.selectEvent', {
      title: action.label,
    });

    this.sendChatRequest(message, action.eventId);
  }

  // ========================================
  // START NEW CHAT
  // ========================================

  startNewChat(): void {
    if (!this.isActivePage() || this.isSending()) {
      return;
    }

    this.cancelConversationRequest();

    this.closeHistory();

    this.conversationId = null;

    this.messageText = '';

    this.messages.set([this.createWelcomeMessage()]);

    this.scrollToBottom();
  }

  // ========================================
  // OPEN HISTORY
  // ========================================

  openHistory(): void {
    if (!this.isActivePage() || this.isSending()) {
      return;
    }

    this.cancelHistoryRequest();

    this.showHistory.set(true);

    this.historyPage = 1;

    this.conversations.set([]);

    this.hasMoreHistory.set(false);

    this.loadHistoryPage(1);
  }

  // ========================================
  // CLOSE HISTORY
  // ========================================

  closeHistory(): void {
    this.showHistory.set(false);

    this.cancelHistoryRequest();

    this.cancelConversationRequest();
  }

  // ========================================
  // LOAD HISTORY
  // ========================================

  private loadHistoryPage(pageNumber: number): void {
    if (!this.isActivePage() || !this.showHistory() || this.isHistoryLoading()) {
      return;
    }

    const version = ++this.historyVersion;

    this.isHistoryLoading.set(true);

    this.historyError.set(null);

    const isCurrent = (): boolean =>
      this.isActivePage() && this.showHistory() && version === this.historyVersion;

    this.historyRequest = this.chatbotService
      .getConversations(pageNumber)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          this.historyPage = response.currentPage;

          if (pageNumber === 1) {
            this.conversations.set(response.data);
          } else {
            this.conversations.update((current) => {
              const merged = new Map<number, ChatConversationSummaryResponse>();

              for (const item of current) {
                merged.set(item.id, item);
              }

              for (const item of response.data) {
                merged.set(item.id, item);
              }

              return [...merged.values()];
            });
          }

          this.hasMoreHistory.set(response.nextPage !== null && response.nextPage !== undefined);

          this.isHistoryLoading.set(false);

          this.historyError.set(null);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load chat history:', error);

          this.isHistoryLoading.set(false);

          this.historyError.set(
            pageNumber === 1 ? 'chatbot.historyError' : 'chatbot.loadMoreError',
          );
        },
      });
  }

  // ========================================
  // LOAD MORE HISTORY
  // ========================================

  loadMoreHistory(): void {
    if (
      !this.isActivePage() ||
      !this.hasMoreHistory() ||
      this.isHistoryLoading() ||
      this.isOpeningConversation()
    ) {
      return;
    }

    this.loadHistoryPage(this.historyPage + 1);
  }

  // ========================================
  // RETRY HISTORY
  // ========================================

  retryHistory(): void {
    if (!this.isActivePage() || this.isHistoryLoading()) {
      return;
    }

    const error = this.historyError();

    this.loadHistoryPage(error === 'chatbot.loadMoreError' ? this.historyPage + 1 : 1);
  }

  // ========================================
  // OPEN EXISTING CONVERSATION
  // ========================================

  openConversation(id: number): void {
    if (
      !this.isActivePage() ||
      this.isSending() ||
      !this.showHistory() ||
      !Number.isSafeInteger(id) ||
      id < 1
    ) {
      return;
    }

    this.cancelConversationRequest();

    const version = this.conversationVersion;

    this.isOpeningConversation.set(true);

    const isCurrent = (): boolean =>
      this.isActivePage() && this.showHistory() && version === this.conversationVersion;

    this.conversationRequest = this.chatbotService
      .getConversationDetailsById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (conversation) => {
          if (!isCurrent()) {
            return;
          }

          this.conversationId = conversation.id;

          this.messageText = '';

          const messages: ChatUiMessage[] = conversation.messages.map((message) => ({
            role: message.role === 'user' ? 'user' : 'assistant',

            content: message.content,
          }));

          this.messages.set(messages.length > 0 ? messages : [this.createWelcomeMessage()]);

          this.isOpeningConversation.set(false);

          this.closeHistory();

          this.scrollToBottom();
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load conversation:', error);

          this.isOpeningConversation.set(false);

          this.feedback.error(
            this.translation.t('chatbot.conversationError'),

            this.translation.t('chatbot.assistant'),
          );
        },
      });
  }

  // ========================================
  // REQUEST CANCELLATION
  // ========================================

  private cancelHistoryRequest(): void {
    this.historyVersion++;

    this.historyRequest?.unsubscribe();

    this.historyRequest = undefined;

    this.isHistoryLoading.set(false);
  }

  private cancelConversationRequest(): void {
    this.conversationVersion++;

    this.conversationRequest?.unsubscribe();

    this.conversationRequest = undefined;

    this.isOpeningConversation.set(false);
  }

  // ========================================
  // SCROLL MANAGEMENT
  // ========================================

  private scrollToBottom(): void {
    if (this.scrollTimer !== undefined) {
      clearTimeout(this.scrollTimer);
    }

    this.scrollTimer = setTimeout(() => {
      this.scrollTimer = undefined;

      if (!this.isActivePage()) {
        return;
      }

      const container = this.messagesContainer?.nativeElement;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnDestroy(): void {
    this.destroyed = true;

    this.cancelHistoryRequest();

    this.cancelConversationRequest();

    if (this.scrollTimer !== undefined) {
      clearTimeout(this.scrollTimer);

      this.scrollTimer = undefined;
    }
  }
}
