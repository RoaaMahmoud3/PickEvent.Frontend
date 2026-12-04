import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { TranslationService } from '../../../core/services/translation.service';

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  protected readonly translation = inject(TranslationService);

  readonly title = input<string>();
  readonly message = input<string>();

  readonly showRetry = input(true);
  readonly retryLabel = input<string>();
  readonly isRetrying = input(false);

  readonly retry = output<void>();

  readonly displayTitle = computed(() => this.title() ?? this.translation.t('common.errorTitle'));

  readonly displayMessage = computed(
    () => this.message() ?? this.translation.t('common.errorMessage'),
  );

  readonly displayRetryLabel = computed(
    () => this.retryLabel() ?? this.translation.t('common.tryAgain'),
  );

  onRetry(): void {
    if (this.isRetrying() || !this.showRetry()) {
      return;
    }

    this.retry.emit();
  }
}
