import { Component, computed, inject, input, signal } from '@angular/core';

import { LucideCircleHelp, LucideX } from '@lucide/angular';

import { AdminHelpSection } from '../../models/admin-help.model';
import { TranslationService } from '../../../core/services/translation.service';

@Component({
  selector: 'app-admin-help',
  standalone: true,
  imports: [LucideCircleHelp, LucideX],
  templateUrl: './admin-help.component.html',
  styleUrl: './admin-help.component.css',
})
export class AdminHelpComponent {
  protected readonly translation = inject(TranslationService);

  readonly title = input.required<string>();
  readonly sections = input.required<AdminHelpSection[]>();

  readonly description = input<string>();

  readonly displayDescription = computed(
    () => this.description() ?? this.translation.t('adminHelp.description'),
  );

  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }
}
