import { DatePipe, NgClass } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ChatResponse, SuggestedAction } from '../../models/chatbot.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';
import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

@Component({
  selector: 'app-chatbot-message',
  standalone: true,
  imports: [NgClass, DatePipe, RouterLink, RecommendationImpressionDirective],
  templateUrl: './chatbot-message.component.html',
  styleUrl: './chatbot-message.component.css',
})
export class ChatbotMessageComponent {
  readonly role = input.required<'user' | 'assistant'>();
  readonly content = input.required<string>();
  readonly response = input<ChatResponse>();

  readonly actionSelected = output<SuggestedAction>();

  readonly formattedContent = computed(() =>
    this.content()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>'),
  );

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;
}