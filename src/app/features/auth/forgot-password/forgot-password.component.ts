import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { LucideMail, LucideLock, LucideEye, LucideEyeOff, LucideKeyRound } from '@lucide/angular';

import { catchError, EMPTY, finalize, from, switchMap, tap } from 'rxjs';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

import { passwordMatchValidator } from '../../../shared/helpers/password-match.validator';

import { passwordRequirementsValidator } from '../../../shared/helpers/password-requirements.validator';

import { AuthService } from '../services/auth.service';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../core/services/translation.service';

import type { TranslationKey } from '../../../core/localization/translations';

// ========================================
// RESET STEPS
// ========================================

type ResetStep = 'email' | 'code' | 'password' | 'completed' | 'uncertain';

type ResetOperation = 'send' | 'verify' | 'reset';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ErrorMessageComponent,
    LucideMail,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideKeyRound,
  ],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly step = signal<ResetStep>('email');

  readonly isSubmitting = signal(false);

  readonly showPassword = signal(false);

  readonly showConfirmPassword = signal(false);

  // Keep the reset token in memory only.

  private resetToken = '';

  private resetEmail = '';

  // ========================================
  // STEP 1 — EMAIL FORM
  // ========================================

  readonly emailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,

      validators: [Validators.required, Validators.email, Validators.maxLength(256)],
    }),
  });

  // ========================================
  // STEP 2 — VERIFICATION CODE FORM
  // ========================================

  readonly codeForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,

      validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
    }),
  });

  // ========================================
  // STEP 3 — NEW PASSWORD FORM
  // ========================================

  readonly passwordForm = new FormGroup(
    {
      password: new FormControl('', {
        nonNullable: true,

        validators: [Validators.required, passwordRequirementsValidator],
      }),

      confirmPassword: new FormControl('', {
        nonNullable: true,

        validators: [Validators.required],
      }),
    },

    {
      validators: passwordMatchValidator,
    },
  );

  // ========================================
  // PASSWORD VISIBILITY
  // ========================================

  togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((visible) => !visible);
  }

  // ========================================
  // PASSWORD MISMATCH
  // ========================================

  hasPasswordMismatch(): boolean {
    const control = this.passwordForm.controls.confirmPassword;

    return control.touched && !!control.value && this.passwordForm.hasError('passwordMismatch');
  }

  // ========================================
  // CLEAR RESET CREDENTIALS
  // ========================================

  private clearResetCredentials(): void {
    this.resetToken = '';

    this.codeForm.reset();

    this.passwordForm.reset();

    this.showPassword.set(false);

    this.showConfirmPassword.set(false);
  }

  // ========================================
  // RESTART PASSWORD RESET
  // ========================================

  restartReset(): void {
    if (this.isSubmitting() || this.step() === 'completed') {
      return;
    }

    this.resetFlow();
  }

  private resetFlow(): void {
    this.clearResetCredentials();

    this.resetEmail = '';

    this.emailForm.markAsUntouched();

    this.step.set('email');
  }

  // ========================================
  // STEP 1 — SEND VERIFICATION CODE
  // ========================================

  sendCode(): void {
    if (this.isSubmitting() || this.step() !== 'email') {
      return;
    }

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();

      return;
    }

    const email = this.emailForm.controls.email.value;

    this.clearResetCredentials();

    this.resetEmail = '';

    this.isSubmitting.set(true);

    this.authService
      .forgotPassword(email)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        next: () => {
          this.resetEmail = email;

          this.step.set('code');

          // Use a generic response to avoid
          // revealing whether the account exists.

          this.feedback.success(
            this.translation.t('auth.forgot.feedback.codeSent'),

            this.translation.t('auth.forgot.feedback.codeSentTitle'),
          );
        },

        error: (error: unknown) => {
          this.showOperationError(error, 'send');
        },
      });
  }

  // ========================================
  // STEP 2 — VERIFY CODE
  // ========================================

  verifyCode(): void {
    if (this.isSubmitting() || this.step() !== 'code' || !this.resetEmail) {
      return;
    }

    if (this.codeForm.invalid) {
      this.codeForm.markAllAsTouched();

      return;
    }

    const payload = {
      email: this.resetEmail,

      code: this.codeForm.controls.code.value,
    };

    this.isSubmitting.set(true);

    this.authService
      .verifyPasswordResetCode(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        next: (response) => {
          const token = response?.token;

          if (typeof token !== 'string' || !token.trim()) {
            this.feedback.error(
              this.translation.t('auth.forgot.feedback.verifyUncertain'),

              this.translation.t('auth.forgot.feedback.verifyFailedTitle'),
            );

            return;
          }

          // The code has been consumed.
          // Keep only the issued reset token.

          this.resetToken = token;

          this.codeForm.reset();

          this.passwordForm.reset();

          this.step.set('password');
        },

        error: (error: unknown) => {
          this.showOperationError(error, 'verify');
        },
      });
  }

  // ========================================
  // STEP 3 — RESET PASSWORD
  // ========================================

  resetPassword(): void {
    if (this.isSubmitting() || this.step() !== 'password') {
      return;
    }

    if (!this.resetToken || !this.resetEmail) {
      this.feedback.warning(this.translation.t('auth.forgot.feedback.invalidToken'));

      this.resetFlow();

      return;
    }

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();

      return;
    }

    const payload = {
      email: this.resetEmail,

      token: this.resetToken,

      newPassword: this.passwordForm.controls.password.value,
    };

    this.isSubmitting.set(true);

    this.authService
      .resetPassword(payload)
      .pipe(
        // ========================================
        // RESET REQUEST ERROR
        // ========================================

        catchError((error: unknown) => {
          this.handleResetError(error);

          return EMPTY;
        }),

        // ========================================
        // PASSWORD RESET SUCCESS
        // ========================================

        tap(() => {
          this.clearResetCredentials();

          this.resetEmail = '';

          this.step.set('completed');

          this.feedback.success(
            this.translation.t('auth.forgot.feedback.success'),

            this.translation.t('auth.forgot.feedback.successTitle'),
          );
        }),

        // ========================================
        // RETURN TO LOGIN
        // ========================================

        switchMap(() =>
          from(this.router.navigate(['/login'])).pipe(
            tap((navigated) => {
              if (!navigated) {
                this.showCompletedMessage();
              }
            }),

            catchError(() => {
              this.showCompletedMessage();

              return EMPTY;
            }),
          ),
        ),

        // ========================================
        // SUBSCRIPTION CLEANUP
        // ========================================

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        error: () => {
          if (this.step() === 'completed') {
            this.showCompletedMessage();
          } else {
            this.showUncertainReset();
          }
        },
      });
  }

  // ========================================
  // RESET ERROR HANDLING
  // ========================================

  private handleResetError(error: unknown): void {
    const key = this.resolveOperationError(error, 'reset');

    if (key === 'auth.forgot.feedback.invalidToken') {
      this.resetFlow();
    } else if (key === 'auth.forgot.feedback.uncertain') {
      this.showUncertainReset();

      return;
    }

    this.feedback.error(
      this.translation.t(key),

      this.translation.t('auth.forgot.feedback.resetFailedTitle'),
    );
  }

  // ========================================
  // UNCERTAIN RESET RESULT
  // ========================================

  private showUncertainReset(): void {
    this.clearResetCredentials();

    this.resetEmail = '';

    this.step.set('uncertain');

    this.feedback.warning(this.translation.t('auth.forgot.feedback.uncertain'));
  }

  // ========================================
  // COMPLETED RESET MESSAGE
  // ========================================

  private showCompletedMessage(): void {
    this.feedback.warning(this.translation.t('auth.forgot.feedback.completed'));
  }

  // ========================================
  // LOCALIZED OPERATION ERROR
  // ========================================

  private showOperationError(error: unknown, operation: ResetOperation): void {
    const key = this.resolveOperationError(error, operation);

    const title: TranslationKey =
      operation === 'verify'
        ? 'auth.forgot.feedback.verifyFailedTitle'
        : operation === 'reset'
          ? 'auth.forgot.feedback.resetFailedTitle'
          : 'common.errorTitle';

    this.feedback.error(
      this.translation.t(key),

      this.translation.t(title),
    );
  }

  // ========================================
  // API ERROR MAPPING
  // ========================================

  private resolveOperationError(error: unknown, operation: ResetOperation): TranslationKey {
    const fallback: TranslationKey =
      operation === 'send'
        ? 'auth.forgot.feedback.sendFailed'
        : operation === 'verify'
          ? 'auth.forgot.feedback.verifyFailed'
          : 'auth.forgot.feedback.resetFailed';

    if (!(error instanceof HttpErrorResponse)) {
      return operation === 'reset'
        ? 'auth.forgot.feedback.uncertain'
        : operation === 'verify'
          ? 'auth.forgot.feedback.verifyUncertain'
          : fallback;
    }

    const code = error.error?.title;

    switch (code) {
      case 'Auth.InvalidPasswordResetCode':
        return 'auth.forgot.feedback.invalidCode';

      case 'Auth.InvalidResetToken':
      case 'Identity.InvalidToken':
        return 'auth.forgot.feedback.invalidToken';

      case 'Identity.PasswordTooShort':
        return 'validation.password.minLength';

      case 'Identity.PasswordRequiresUpper':
        return 'validation.password.uppercase';

      case 'Identity.PasswordRequiresLower':
        return 'validation.password.lowercase';

      case 'Identity.PasswordRequiresDigit':
        return 'validation.password.digit';

      case 'Identity.PasswordRequiresNonAlphanumeric':
        return 'validation.password.specialChar';

      case 'Identity.PasswordRequiresUniqueChars':
        return 'auth.validation.passwordRequirements';

      case 'Identity.InvalidEmail':
        return 'validation.email';
    }

    // ========================================
    // RATE LIMIT
    // ========================================

    if (error.status === 429) {
      return 'auth.error.tooManyRequests';
    }

    // ========================================
    // NETWORK / UNCERTAIN RESPONSE
    // ========================================

    if (
      error.status === 0 ||
      error.status === 408 ||
      error.status >= 500 ||
      (error.status >= 200 && error.status < 300)
    ) {
      if (operation === 'reset') {
        return 'auth.forgot.feedback.uncertain';
      }

      if (operation === 'verify') {
        return 'auth.forgot.feedback.verifyUncertain';
      }

      return error.status === 0 ? 'auth.error.network' : 'auth.error.server';
    }

    // ========================================
    // VALIDATION ERROR
    // ========================================

    if (error.status === 400) {
      return operation === 'verify'
        ? 'auth.forgot.feedback.invalidCode'
        : 'auth.forgot.feedback.invalidRequest';
    }

    return fallback;
  }
}
