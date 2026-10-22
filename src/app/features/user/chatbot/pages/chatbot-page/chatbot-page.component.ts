import { DatePipe, Location } from '@angular/common';
import { Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideHistory, LucidePlus, LucideSend, LucideX } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { BasketService } from '../../../basket/services/basket.service';
import { ChatbotMessageComponent } from '../../components/chatbot-message/chatbot-message.component';
import {
  ChatConversationSummaryResponse,
  ChatResponse,
  SuggestedAction,
} from '../../models/chatbot.model';
import { ChatbotService } from '../../services/chatbot.service';

type ChatUiMessage = {
  role: 'user' | 'assistant';
  content: string;
  response?: ChatResponse;
};

@Component({
  selector: 'app-chatbot-page',
  standalone: true,
  imports: [
    FormsModule,
    LucideX,
    LucideSend,
    LucideHistory,
    LucidePlus,
    ChatbotMessageComponent,
    DatePipe,
  ],
  templateUrl: './chatbot-page.component.html',
  styleUrl: './chatbot-page.component.css',
})
export class ChatbotPageComponent {
  private readonly location = inject(Location);
  private readonly chatbotService = inject(ChatbotService);
  private readonly basketService = inject(BasketService);
  private readonly feedback = inject(UiFeedbackService);

  private readonly welcomeMessage = 'Hi! I’m your PickEvent Assistant. How can I help you today?';

  @ViewChild('messagesContainer')
  private messagesContainer?: ElementRef<HTMLDivElement>;

  messageText = '';

  private conversationId: number | null = null;
  private historyPage = 1;

  readonly showHistory = signal(false);
  readonly hasMoreHistory = signal(false);

  readonly conversations = signal<ChatConversationSummaryResponse[]>([]);

  readonly messages = signal<ChatUiMessage[]>([
    {
      role: 'assistant',
      content: this.welcomeMessage,
    },
  ]);

  readonly isSending = signal(false);

  closeAssistant(): void {
    this.location.back();
  }

  sendMessage(): void {
    const message = this.messageText.trim();

    if (!message || this.isSending()) {
      return;
    }

    this.isSending.set(true);

    const previousBasketQuantity = this.basketService.basket()?.totalQuantity ?? 0;

    this.messages.update((messages) => [
      ...messages,
      {
        role: 'user',
        content: message,
      },
    ]);

    this.messageText = '';
    this.scrollToBottom();

    this.chatbotService
      .sendMessage({
        conversationId: this.conversationId,
        message,
      })
      .subscribe({
        next: (response) => {
          this.isSending.set(false);
          this.conversationId = response.conversationId;

          this.messages.update((messages) => [
            ...messages,
            {
              role: 'assistant',
              content: response.message,
              response,
            },
          ]);

          this.basketService.getBasket().subscribe({
            next: (basket) => {
              if (basket.totalQuantity > previousBasketQuantity) {
                this.feedback.success('Event added to your basket', 'Basket');
              }
            },
            error: (error) => {
              console.error('Failed to refresh basket', error);
            },
          });

          this.scrollToBottom();
        },
        error: (error) => {
          this.isSending.set(false);

          console.error('Failed to send chat message', error);

          const errorMessage =
            error?.error?.detail ||
            'I could not complete that request right now. Please try again.';

          this.messages.update((messages) => [
            ...messages,
            {
              role: 'assistant',
              content: errorMessage,
            },
          ]);

          this.scrollToBottom();
        },
      });
  }

  sendSuggestedAction(action: SuggestedAction): void {
    this.messageText = action.label;
    this.sendMessage();
  }

  startNewChat(): void {
    this.conversationId = null;
    this.messageText = '';
    this.showHistory.set(false);

    this.messages.set([
      {
        role: 'assistant',
        content: this.welcomeMessage,
      },
    ]);
  }

  openHistory(): void {
    this.showHistory.set(true);
    this.historyPage = 1;

    this.chatbotService.getConversations(this.historyPage).subscribe({
      next: (response) => {
        this.conversations.set(response.data);
        this.hasMoreHistory.set(response.nextPage !== null);
      },
      error: (error) => {
        console.error('Failed to load chat history', error);
      },
    });
  }

  loadMoreHistory(): void {
    const nextPage = this.historyPage + 1;

    this.chatbotService.getConversations(nextPage).subscribe({
      next: (response) => {
        this.historyPage = nextPage;

        this.conversations.update((conversations) => [...conversations, ...response.data]);

        this.hasMoreHistory.set(response.nextPage !== null);
      },
      error: (error) => {
        console.error('Failed to load more chat history', error);
      },
    });
  }

  openConversation(id: number): void {
    this.chatbotService.getConversationDetailsById(id).subscribe({
      next: (conversation) => {
        this.conversationId = conversation.id;

        this.messages.set(
          conversation.messages.map((message) => ({
            role: message.role === 'user' ? 'user' : 'assistant',
            content: message.content,
          })),
        );

        this.showHistory.set(false);
        this.scrollToBottom();
      },
      error: (error) => {
        console.error('Failed to load conversation', error);
      },
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const container = this.messagesContainer?.nativeElement;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }
}
