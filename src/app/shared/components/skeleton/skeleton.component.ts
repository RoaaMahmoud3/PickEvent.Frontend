import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';

import { TranslationService } from '../../../core/services/translation.service';

export type SkeletonVariant =
  | 'event-card'
  | 'booking-card'
  | 'booking-details'
  | 'basket'
  | 'event-details'
  | 'hero'
  | 'category'
  | 'interest'
  | 'notification'
  | 'calendar'
  | 'checkout'
  | 'review'
  // Admin pages
  | 'dashboard'
  | 'admin-events'
  | 'admin-bookings'
  | 'admin-booking-details'
  | 'admin-categories'
  | 'admin-users'
  | 'admin-form'
  | 'admin-sessions'
  | 'admin-ticket-packages';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  templateUrl: './skeleton.component.html',
  styleUrl: './skeleton.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonComponent {
  protected readonly translation = inject(TranslationService);

  readonly variant = input<SkeletonVariant>('event-card');

  readonly count = input(3, {
    transform: numberAttribute,
  });

  readonly placeholders = computed(() => {
    const value = this.count();

    const safeCount = Number.isFinite(value) ? Math.min(12, Math.max(1, Math.floor(value))) : 3;

    return Array.from({ length: safeCount }, (_, index) => index);
  });
}
