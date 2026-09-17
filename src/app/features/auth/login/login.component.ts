import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideMail, LucideLock, LucideEye, LucideEyeOff } from '@lucide/angular';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { InterestsService } from '../../user/interests/services/interests.service';
import { AuthService } from '../services/auth.service';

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

  showPassword = false;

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
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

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

        const role = this.authService.getRole();

        if (role === 'Admin') {
          this.router.navigate(['/admin']);
          return;
        }

        this.interestsService.getMyInterests().subscribe({
          next: (interests) => {
            this.router.navigate([interests.length > 0 ? '/explore' : '/interests']);
          },
          error: (error) => {
            console.error('Failed to check interests:', error);
          },
        });
      },

      error: (error) => {
        console.error('Login failed:', error);
      },
    });
  }
}
