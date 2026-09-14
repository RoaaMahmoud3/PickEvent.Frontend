import { ChangeDetectorRef, Component, effect, inject, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { PasswordRequirementErrors } from '../../helpers/password-requirements.validator';
@Component({
  imports: [],
  selector: 'app-error-message',
  styleUrl: './error-message.component.css',
  templateUrl: './error-message.component.html',
})
export class ErrorMessageComponent {
  control = input.required<AbstractControl>();
  label = input.required<string>();
  patternMessage = input<string>();

  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    effect((onCleanup) => {
      const control = this.control();

      const subscription = control.events.subscribe(() => {
        this.cdr.markForCheck();
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }

  protected getPasswordRequirements(): string[] {
    const control = this.control();

    if (!control.touched) {
      return [];
    }

    const errors: PasswordRequirementErrors | null =
      control.getError('passwordRequirements');

    if (!errors) {
      return [];
    }

    const messages: string[] = [];

    if (errors.minLength) messages.push('At least 8 characters');
    if (errors.uppercase) messages.push('At least one uppercase letter');
    if (errors.lowercase) messages.push('At least one lowercase letter');
    if (errors.digit) messages.push('At least one digit');
    if (errors.specialChar) messages.push('At least one special character');

    return messages;
  }

  protected getMessage(): string | null {
    const control = this.control();

    if (!control.touched) {
      return null;
    }

    if (control.hasError('required')) {
      return `${this.label()} is required.`;
    }

    if (control.hasError('email')) {
      return 'Email format is invalid.';
    }

    if (control.hasError('maxlength')) {
      return `${this.label()} cannot exceed ${control.getError('maxlength').requiredLength} characters.`;
    }

    if (control.hasError('minlength')) {
      return `${this.label()} must be at least ${control.getError('minlength').requiredLength} characters.`;
    }

    if (control.hasError('pattern')) {
      return this.patternMessage() ?? `${this.label()} format is invalid.`;
    }

    return null;
  }
}
