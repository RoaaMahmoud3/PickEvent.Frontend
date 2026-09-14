import { DatePipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ChatResponse, SuggestedAction } from '../../models/chatbot.model';

@Component({
  selector: 'app-chatbot-message',
  standalone: true,
  imports: [NgClass, DatePipe, RouterLink],
  templateUrl: './chatbot-message.component.html',
  styleUrl: './chatbot-message.component.css',
})
export class ChatbotMessageComponent {
  @Input({ required: true }) role!: 'user' | 'assistant';
  @Input({ required: true }) content = '';
  @Input() response?: ChatResponse;

  @Output() actionSelected = new EventEmitter<SuggestedAction>();

  get formattedContent(): string {
    return this.content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }
}