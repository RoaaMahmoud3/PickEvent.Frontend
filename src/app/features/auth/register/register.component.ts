import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import {
  LucideUser,
  LucideMail,
  LucidePhone,
  LucideLock,
  LucideEye,
  LucideEyeOff,
} from '@lucide/angular';

import { catchError, EMPTY, finalize, from, switchMap, tap } from 'rxjs';

import { passwordMatchValidator } from '../../../shared/helpers/password-match.validator';

import { passwordRequirementsValidator } from '../../../shared/helpers/password-requirements.validator';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

import { AuthService } from '../services/auth.service';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../core/services/translation.service';

import type { TranslationKey } from '../../../core/localization/translations';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ErrorMessageComponent,
    RouterLink,
    LucideUser,
    LucideMail,
    LucidePhone,
    LucideLock,
    LucideEye,
    LucideEyeOff,
  ],
  styleUrl: './register.component.css',
  templateUrl: './register.component.html',
})
export class RegisterComponent {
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

  readonly showPassword = signal(false);

  readonly showConfirmPassword = signal(false);

  readonly isSubmitting = signal(false);

  readonly accountCreated = signal(false);

  // ========================================
  // REGISTER FORM
  // ========================================

  readonly registerForm = new FormGroup(
    {
      // FULL NAME

      fullName: new FormControl('', {
        nonNullable: true,

        validators: [
          Validators.required,
          Validators.maxLength(150),
          Validators.pattern(/^\s*\S+(?:\s+\S+)+\s*$/),
        ],
      }),

      // EMAIL

      email: new FormControl('', {
        nonNullable: true,

        validators: [Validators.required, Validators.email, Validators.maxLength(256)],
      }),

      // EGYPTIAN PHONE NUMBER

      phoneNumber: new FormControl('', {
        nonNullable: true,

        validators: [Validators.required, Validators.pattern(/^(01[0125]\d{8}|\+201[0125]\d{8})$/)],
      }),

      // PASSWORD

      password: new FormControl('', {
        nonNullable: true,

        validators: [Validators.required, passwordRequirementsValidator],
      }),

      // CONFIRM PASSWORD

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
    const control = this.registerForm.controls.confirmPassword;

    return control.touched && !!control.value && this.registerForm.hasError('passwordMismatch');
  }

  // ========================================
  // REGISTER SUBMISSION
  // ========================================

  onSubmit(): void {
    if (this.isSubmitting() || this.accountCreated()) {
      return;
    }

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();

      return;
    }

    this.isSubmitting.set(true);

    const { fullName, email, phoneNumber, password } = this.registerForm.getRawValue();

    // ========================================
    // REQUEST PAYLOAD
    // ========================================

    const payload = {
      fullName: fullName.trim(),

      email,

      phoneNumber,

      password,
    };

    this.authService
      .register(payload)
      .pipe(
        // ========================================
        // REGISTER ERROR
        // ========================================

        catchError((error: unknown) => {
          this.showRegisterError(error);

          return EMPTY;
        }),

        // ========================================
        // REGISTER SUCCESS
        // ========================================

        tap(() => {
          this.accountCreated.set(true);

          this.showPassword.set(false);
          this.showConfirmPassword.set(false);

          this.registerForm.controls.password.reset();
          this.registerForm.controls.confirmPassword.reset();

          this.feedback.success(
            this.translation.t('auth.register.successMessage'),

            this.translation.t('auth.register.successTitle'),
          );
        }),

        // ========================================
        // NAVIGATE TO LOGIN
        // ========================================

        switchMap(() =>
          from(this.router.navigate(['/login'])).pipe(
            tap((navigated) => {
              if (!navigated) {
                this.showNavigationError();
              }
            }),

            catchError(() => {
              this.showNavigationError();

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
        error: (error: unknown) => {
          if (this.accountCreated()) {
            this.showNavigationError();
          } else {
            this.showRegisterError(error);
          }
        },
      });
  }

  // ========================================
  // LOCALIZED REGISTER ERROR
  // ========================================

  private showRegisterError(error: unknown): void {
    const key = this.resolveRegisterError(error);

    this.feedback.error(
      this.translation.t(key),

      this.translation.t('auth.register.errorTitle'),
    );
  }

  // ========================================
  // NAVIGATION ERROR
  // ========================================

  private showNavigationError(): void {
    this.feedback.warning(this.translation.t('auth.register.accountCreated'));
  }

  // ========================================
  // BACKEND ERROR MAPPING
  // ========================================

  private resolveRegisterError(error: unknown): TranslationKey {
    if (!(error instanceof HttpErrorResponse)) {
      return 'auth.register.failed';
    }

    const code = error.error?.title;

    switch (code) {
      // DUPLICATE EMAIL

      case 'Auth.EmailAlreadyExists':
      case 'Identity.DuplicateEmail':
      case 'Identity.DuplicateUserName':
        return 'auth.register.emailExists';

      // INVALID EMAIL

      case 'Identity.InvalidEmail':
        return 'validation.email';

      // PASSWORD REQUIREMENTS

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

      // INVALID USER NAME

      case 'Identity.InvalidUserName':
        return 'auth.register.invalidRequest';
    }

    // ========================================
    // HTTP STATUS FALLBACK
    // ========================================

    // The server may have created the account
    // before the response was interrupted.

    if (
      error.status === 0 ||
      error.status === 408 ||
      error.status >= 500 ||
      (error.status >= 200 && error.status < 300)
    ) {
      return 'auth.register.uncertain';
    }

    if (error.status === 429) {
      return 'auth.error.tooManyRequests';
    }

    if (error.status === 400) {
      return 'auth.register.invalidRequest';
    }

    return 'auth.register.failed';
  }
}
