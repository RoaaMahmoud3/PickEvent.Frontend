import { Component, input, signal } from '@angular/core';

import { LucideCircleHelp, LucideX } from '@lucide/angular';

import { AdminHelpSection } from '../../models/admin-help.model';

@Component({
  selector: 'app-admin-help',
  standalone: true,
  imports: [LucideCircleHelp, LucideX],
  templateUrl: './admin-help.component.html',
  styleUrl: './admin-help.component.css',
})
export class AdminHelpComponent {
  readonly title = input.required<string>();
  readonly sections = input.required<AdminHelpSection[]>();

  readonly description = input(
    'Use this guide whenever you need a quick explanation of the settings on this page.',
  );

  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }
}
