import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { LucideMail, LucideLock, LucideEye, LucideEyeOff } from '@lucide/angular';

import { catchError, EMPTY, finalize, from, map, of, switchMap } from 'rxjs';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

import { InterestsService } from '../../user/interests/services/interests.service';

import { AuthService } from '../services/auth.service';

import { UiFeedbackService } from '../../../core/services/ui-feedback.service';

import { TranslationService } from '../../../core/services/translation.service';

import type { TranslationKey } from '../../../core/localization/translations';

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
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly authService = inject(AuthService);

  private readonly interestsService = inject(InterestsService);

  private readonly router = inject(Router);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly showPassword = signal(false);

  readonly isSubmitting = signal(false);

  // ========================================
  // LOGIN FORM
  // ========================================

  readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),

    rememberMe: new FormControl(false, {
      nonNullable: true,
    }),
  });

  // ========================================
  // PASSWORD VISIBILITY
  // ========================================

  togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  // ========================================
  // LOGIN SUBMISSION
  // ========================================

  onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();

      return;
    }

    this.isSubmitting.set(true);

    const { email, password, rememberMe } = this.loginForm.getRawValue();

    const payload = {
      email,
      password,
    };

    this.authService
      .login(payload)
      .pipe(
        // ========================================
        // LOGIN ERROR
        // ========================================

        catchError((error: unknown) => {
          this.showLoginError(error);

          return EMPTY;
        }),

        // ========================================
        // SAVE AUTHENTICATED SESSION
        // ========================================

        switchMap((response) => {
          this.authService.saveTokens(
            response.accessToken,
            response.refreshToken,
            response.accessTokenExpiresAt,
            rememberMe,
          );

          this.authService.saveUserFullName(response.fullName, rememberMe);

          const sessionVersion = this.authService.getSessionVersion();

          this.feedback.success(
            this.translation.t('auth.login.successMessage'),
            this.translation.t('auth.login.successTitle'),
          );

          // ========================================
          // ADMIN NAVIGATION
          // ========================================

          const role = this.authService.getRole();

          if (role === 'Admin') {
            return of({
              path: '/admin',
              sessionVersion,
            });
          }

          // ========================================
          // USER INTERESTS
          // ========================================

          return this.interestsService.getMyInterests().pipe(
            map((interests) => ({
              path: interests.length >= 3 ? '/explore' : '/interests',

              sessionVersion,
            })),

            catchError(() => {
              if (sessionVersion === this.authService.getSessionVersion()) {
                this.feedback.error(
                  this.translation.t('auth.login.interestsError'),
                  this.translation.t('common.errorTitle'),
                );
              }

              return EMPTY;
            }),
          );
        }),

        // ========================================
        // NAVIGATE TO THE CORRECT PAGE
        // ========================================

        switchMap(({ path, sessionVersion }) => {
          // Ignore navigation belonging to
          // a previous authentication session.

          if (sessionVersion !== this.authService.getSessionVersion()) {
            return EMPTY;
          }

          return from(this.router.navigate([path])).pipe(
            map((navigated) => {
              if (!navigated && sessionVersion === this.authService.getSessionVersion()) {
                this.showNavigationError();
              }

              return navigated;
            }),

            catchError(() => {
              if (sessionVersion === this.authService.getSessionVersion()) {
                this.showNavigationError();
              }

              return EMPTY;
            }),
          );
        }),

        // ========================================
        // CLEANUP
        // ========================================

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        error: (error: unknown) => {
          this.showLoginError(error);
        },
      });
  }

  // ========================================
  // LOCALIZED LOGIN ERROR
  // ========================================

  private showLoginError(error: unknown): void {
    const key = this.resolveLoginError(error);

    this.feedback.error(this.translation.t(key), this.translation.t('auth.login.errorTitle'));
  }

  // ========================================
  // LOCALIZED NAVIGATION ERROR
  // ========================================

  private showNavigationError(): void {
    this.feedback.error(
      this.translation.t('auth.login.navigationError'),
      this.translation.t('common.errorTitle'),
    );
  }

  // ========================================
  // BACKEND ERROR MAPPING
  // ========================================

  private resolveLoginError(error: unknown): TranslationKey {
    if (!(error instanceof HttpErrorResponse)) {
      return 'auth.login.failed';
    }

    const code = error.error?.title;

    switch (code) {
      case 'Auth.InvalidCredentials':
        return 'auth.login.invalidCredentials';

      case 'Auth.AccountLockedOut':
        return 'auth.login.accountLocked';
    }

    // ========================================
    // HTTP STATUS FALLBACK
    // ========================================

    if (error.status === 0) {
      return 'auth.error.network';
    }

    if (error.status === 429) {
      return 'auth.error.tooManyRequests';
    }

    if (error.status === 401) {
      return 'auth.login.invalidCredentials';
    }

    if (error.status === 400) {
      return 'auth.login.invalidRequest';
    }

    if (error.status >= 500) {
      return 'auth.error.server';
    }

    return 'auth.login.failed';
  }
}
