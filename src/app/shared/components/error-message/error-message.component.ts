import { ChangeDetectorRef, Component, effect, inject, input } from '@angular/core';

import { AbstractControl } from '@angular/forms';

import { PasswordRequirementErrors } from '../../helpers/password-requirements.validator';
import { TranslationService } from '../../../core/services/translation.service';

@Component({
  imports: [],
  selector: 'app-error-message',
  styleUrl: './error-message.component.css',
  templateUrl: './error-message.component.html',
})
export class ErrorMessageComponent {
  private readonly translation = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly control = input.required<AbstractControl>();
  readonly label = input.required<string>();
  readonly patternMessage = input<string>();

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

    const errors: PasswordRequirementErrors | null = control.getError('passwordRequirements');

    if (!errors) {
      return [];
    }

    const messages: string[] = [];

    if (errors.minLength) {
      messages.push(this.translation.t('validation.password.minLength'));
    }

    if (errors.uppercase) {
      messages.push(this.translation.t('validation.password.uppercase'));
    }

    if (errors.lowercase) {
      messages.push(this.translation.t('validation.password.lowercase'));
    }

    if (errors.digit) {
      messages.push(this.translation.t('validation.password.digit'));
    }

    if (errors.specialChar) {
      messages.push(this.translation.t('validation.password.specialChar'));
    }

    return messages;
  }

  protected getMessage(): string | null {
    const control = this.control();

    if (!control.touched) {
      return null;
    }

    const field = this.label();

    if (control.hasError('required')) {
      return this.translation.t('validation.required', {
        field,
      });
    }

    if (control.hasError('email')) {
      return this.translation.t('validation.email');
    }

    if (control.hasError('maxlength')) {
      return this.translation.t('validation.maxLength', {
        field,
        length: control.getError('maxlength').requiredLength,
      });
    }

    if (control.hasError('minlength')) {
      return this.translation.t('validation.minLength', {
        field,
        length: control.getError('minlength').requiredLength,
      });
    }

    if (control.hasError('pattern')) {
      return (
        this.patternMessage() ??
        this.translation.t('validation.pattern', {
          field,
        })
      );
    }

    return null;
  }
}
