import { Component, inject, signal } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideUser,
  LucideMail,
  LucidePhone,
  LucideLock,
  LucideEye,
  LucideEyeOff,
} from '@lucide/angular';
import { passwordMatchValidator } from '../../../shared/helpers/password-match.validator';
import { passwordRequirementsValidator } from '../../../shared/helpers/password-requirements.validator';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { AuthService } from '../services/auth.service';
import { Router, RouterLink } from '@angular/router';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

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
  showPassword = false;
  showConfirmPassword = false;
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);

  readonly isSubmitting = signal(false);

  registerForm = new FormGroup(
    {
      fullName: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.maxLength(150),
          Validators.pattern(/^\s*\S+(?:\s+\S+)+\s*$/),],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email, Validators.maxLength(256)],
      }),
      phoneNumber: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^(01[0125]\d{8}|\+201[0125]\d{8})$/)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, passwordRequirementsValidator],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordMatchValidator },
  );

  onSubmit(): void {
    if (this.registerForm.invalid || this.isSubmitting()) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const { fullName, email, phoneNumber, password } = this.registerForm.getRawValue();
    const payload = { fullName: fullName.trim(), email, phoneNumber, password };

    this.authService.register(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.feedback.success('Your account was created successfully.', 'Registration successful');

        this.router.navigate(['/login']);
      },

      error: (error) => {
        this.isSubmitting.set(false);
        console.error('Register failed:', error);
        const errorDetail = error?.error?.detail;

        this.feedback.error(errorDetail ?? 'Could not create your account.', 'Registration failed');
      },
    });
  }
}
