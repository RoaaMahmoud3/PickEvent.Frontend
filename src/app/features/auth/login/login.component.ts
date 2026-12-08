import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { LucideMail, LucideLock, LucideEye, LucideEyeOff } from '@lucide/angular';

import { catchError, EMPTY, finalize, from, map, of, switchMap } from 'rxjs';

import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

import { InterestsService } from '../../user/interests/services/interests.service';

import { AuthService, SessionChangedError } from '../services/auth.service';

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

    this.authService
      .login({ email, password }, rememberMe)
      .pipe(
        // ========================================
        // LOGIN FAILURE
        // ========================================

        catchError((error: unknown) => {
          this.showLoginError(error);

          return EMPTY;
        }),

        // ========================================
        // LOGIN SUCCESS
        // ========================================

        switchMap(() => {
          const session = this.authService.getSessionContext();

          this.showPassword.set(false);

          this.feedback.success(
            this.translation.t('auth.login.successMessage'),
            this.translation.t('auth.login.successTitle'),
          );

          if (this.authService.getRole() === 'Admin') {
            return of({
              path: '/admin',
              session,
            });
          }

          // ========================================
          // CHECK USER INTERESTS
          // ========================================

          return this.interestsService.getMyInterests().pipe(
            map((interests) => ({
              path: interests.length >= 3 ? '/explore' : '/interests',
              session,
            })),

            catchError((error: unknown) => {
              if (
                !(error instanceof SessionChangedError) &&
                this.authService.isCurrentSession(session)
              ) {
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
        // NAVIGATION
        // ========================================

        switchMap(({ path, session }) => {
          if (!this.authService.isCurrentSession(session)) {
            return EMPTY;
          }

          return from(
            this.router.navigate([path], {
              replaceUrl: true,
            }),
          ).pipe(
            map((navigated) => {
              if (!navigated && this.authService.isCurrentSession(session)) {
                this.showNavigationError();
              }

              return navigated;
            }),

            catchError(() => {
              if (this.authService.isCurrentSession(session)) {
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
  // LOGIN ERROR
  // ========================================

  private showLoginError(error: unknown): void {
    if (error instanceof SessionChangedError) {
      return;
    }

    const key = this.resolveLoginError(error);

    this.feedback.error(this.translation.t(key), this.translation.t('auth.login.errorTitle'));
  }

  // ========================================
  // NAVIGATION ERROR
  // ========================================

  private showNavigationError(): void {
    this.feedback.error(
      this.translation.t('auth.login.navigationError'),
      this.translation.t('common.errorTitle'),
    );
  }

  // ========================================
  // API ERROR MAPPING
  // ========================================

  private resolveLoginError(error: unknown): TranslationKey {
    if (!(error instanceof HttpErrorResponse)) {
      return 'auth.login.failed';
    }

    switch (error.error?.title) {
      case 'Auth.InvalidCredentials':
        return 'auth.login.invalidCredentials';

      case 'Auth.AccountLockedOut':
        return 'auth.login.accountLocked';
    }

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
