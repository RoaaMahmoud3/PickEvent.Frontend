import { Component, inject } from '@angular/core';

import { RouterLink } from '@angular/router';

import { LucideBot, LucideMessageSquareMore } from '@lucide/angular';

import { TranslationService } from '../../../../../core/services/translation.service';

@Component({
  selector: 'app-chatbot-badge',
  standalone: true,
  imports: [RouterLink, LucideBot, LucideMessageSquareMore],
  templateUrl: './chatbot-badge.component.html',
  styleUrl: './chatbot-badge.component.css',
})
export class ChatbotBadgeComponent {
  protected readonly translation = inject(TranslationService);
}
