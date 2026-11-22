import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

export type SkeletonVariant =
  | 'event-card'
  | 'booking-card'
  | 'booking-details'
  | 'basket'
  | 'event-details'
  | 'hero'
  | 'category'
  | 'notification'
  | 'calendar'
  | 'checkout';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  templateUrl: './skeleton.component.html',
  styleUrl: './skeleton.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonComponent {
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
