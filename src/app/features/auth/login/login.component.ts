import { Component, inject, signal } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideMail, LucideLock, LucideEye, LucideEyeOff } from '@lucide/angular';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { InterestsService } from '../../user/interests/services/interests.service';
import { AuthService } from '../services/auth.service';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ErrorMessageComponent,
    RouterLink,
    LucideMail,
    LucideLock,
    LucideEye,
    LucideEyeOff,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly interestsService = inject(InterestsService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);

  showPassword = false;

  readonly isSubmitting = signal(false);

  loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    rememberMe: new FormControl(false, { nonNullable: true }),
  });

  onSubmit(): void {
    if (this.loginForm.invalid || this.isSubmitting()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    const { email, password, rememberMe } = this.loginForm.getRawValue();
    const payload = { email, password };

    this.authService.login(payload).subscribe({
      next: (response) => {
        this.authService.saveTokens(
          response.accessToken,
          response.refreshToken,
          response.accessTokenExpiresAt,
          rememberMe,
        );

        this.authService.saveUserFullName(response.fullName, rememberMe);

        this.feedback.success('Welcome back!', 'Login successful');

        const role = this.authService.getRole();

        if (role === 'Admin') {
          this.isSubmitting.set(false);
          this.router.navigate(['/admin']);
          return;
        }

        this.interestsService.getMyInterests().subscribe({
          next: (interests) => {
            this.isSubmitting.set(false);
            this.router.navigate([interests.length >= 3 ? '/explore' : '/interests']);
          },

          error: (error) => {
            this.isSubmitting.set(false);
            console.error('Failed to check interests:', error);
            this.feedback.error(
              'We could not load your interests. Please try again.',
              'Something went wrong',
            );
          },
        });
      },

      error: (error) => {
        this.isSubmitting.set(false);
        console.error('Login failed:', error);
        const errorDetail = error?.error?.detail;

        this.feedback.error(errorDetail ?? 'Invalid email or password.', 'Login failed');
      },
    });
  }
}
