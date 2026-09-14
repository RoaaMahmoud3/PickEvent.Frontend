import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideBot, LucideMessageSquareMore } from '@lucide/angular';

@Component({
  selector: 'app-chatbot-badge',
  standalone: true,
  imports: [
    RouterLink,
    LucideBot,
    LucideMessageSquareMore,
  ],
  templateUrl: './chatbot-badge.component.html',
  styleUrl: './chatbot-badge.component.css',
})
export class ChatbotBadgeComponent {}