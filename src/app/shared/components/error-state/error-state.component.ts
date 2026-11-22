import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');

  readonly message = input('We could not load this content. Please try again.');

  readonly showRetry = input(true);
  readonly retryLabel = input('Try Again');
  readonly isRetrying = input(false);

  readonly retry = output<void>();

  onRetry(): void {
    if (this.isRetrying() || !this.showRetry()) {
      return;
    }

    this.retry.emit();
  }
}
