import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideMail, LucideLock, LucideEye, LucideEyeOff, LucideKeyRound } from '@lucide/angular';
import { ToastrService } from '@openng/ngx-toastr';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { passwordMatchValidator } from '../../../shared/helpers/password-match.validator';
import { passwordRequirementsValidator } from '../../../shared/helpers/password-requirements.validator';
import { AuthService } from '../services/auth.service';

type ResetStep = 'email' | 'code' | 'password';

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
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastrService = inject(ToastrService);

  readonly step = signal<ResetStep>('email');
  readonly isSubmitting = signal(false);

  private resetToken = '';

  showPassword = false;
  showConfirmPassword = false;

  emailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(256)],
    }),
  });

  codeForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
    }),
  });

  passwordForm = new FormGroup(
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

  sendCode(): void {
    if (this.emailForm.invalid || this.isSubmitting()) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const email = this.emailForm.controls.email.value;

    this.authService.forgotPassword(email).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.step.set('code');

        this.toastrService.success(
          'If an account exists for this email, a verification code has been sent.',
          'Check your email',
        );
      },

      error: (error) => {
        this.isSubmitting.set(false);
        console.error('Forgot password failed:', error);

        if (error.status === 429) {
          this.toastrService.error(
            'Too many requests. Please wait a minute and try again.',
            'Please wait',
          );
          return;
        }

        this.toastrService.error(
          'Could not send the verification code. Please try again.',
          'Something went wrong',
        );
      },
    });
  }

  verifyCode(): void {
    if (this.codeForm.invalid || this.isSubmitting()) {
      this.codeForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const payload = {
      email: this.emailForm.controls.email.value,
      code: this.codeForm.controls.code.value,
    };

    this.authService.verifyPasswordResetCode(payload).subscribe({
      next: (response) => {
        this.isSubmitting.set(false);
        this.resetToken = response.token;
        this.step.set('password');
      },

      error: (error) => {
        this.isSubmitting.set(false);
        console.error('Verification failed:', error);

        if (error.status === 429) {
          this.toastrService.error(
            'Too many attempts. Please wait a minute and try again.',
            'Please wait',
          );
          return;
        }

        this.toastrService.error(
          error?.error?.detail ?? 'The verification code is invalid or has expired.',
          'Verification failed',
        );
      },
    });
  }

  resetPassword(): void {
    if (this.passwordForm.invalid || this.isSubmitting() || !this.resetToken) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const payload = {
      email: this.emailForm.controls.email.value,
      token: this.resetToken,
      newPassword: this.passwordForm.controls.password.value,
    };

    this.authService.resetPassword(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.resetToken = '';

        this.toastrService.success(
          'Your password has been changed successfully.',
          'Password reset',
        );

        this.router.navigate(['/login']);
      },

      error: (error) => {
        this.isSubmitting.set(false);
        console.error('Reset password failed:', error);

        if (error.status === 429) {
          this.toastrService.error(
            'Too many requests. Please wait a minute and try again.',
            'Please wait',
          );
          return;
        }

        this.toastrService.error(
          error?.error?.detail ?? 'Could not reset your password. Please try again.',
          'Reset failed',
        );
      },
    });
  }
}
