import { Component, inject } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {LucideUser,LucideMail,LucidePhone,LucideLock,LucideEye,LucideEyeOff,} from '@lucide/angular';
import { passwordMatchValidator } from '../../../shared/helpers/password-match.validator';
import { passwordRequirementsValidator } from '../../../shared/helpers/password-requirements.validator';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';
import { AuthService } from '../services/auth.service';
import { Router , RouterLink  } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule,ErrorMessageComponent,RouterLink ,
            LucideUser,LucideMail,LucidePhone,LucideLock,LucideEye,LucideEyeOff,],
  styleUrl: './register.component.css',
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  //
  showPassword = false;
  showConfirmPassword = false;
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  //
  registerForm = new FormGroup(
    {
      fullName: new FormControl('', {nonNullable: true,validators: [Validators.required, Validators.maxLength(150)]}),
      email: new FormControl('', { nonNullable: true,validators: [Validators.required, Validators.email,Validators.maxLength(256)]}),
      phoneNumber: new FormControl('', { nonNullable: true,validators: [  Validators.required, Validators.pattern(/^(01[0125]\d{8}|\+201[0125]\d{8})$/),]}),
      password: new FormControl('',  {nonNullable: true,validators: [ Validators.required,passwordRequirementsValidator ] }),
      confirmPassword: new FormControl('',  {nonNullable: true,validators: [Validators.required]}),
    },
    { validators: passwordMatchValidator },
  );

  //
  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { fullName, email, phoneNumber, password } = this.registerForm.getRawValue();
    const payload = { fullName, email, phoneNumber, password };

    this.authService.register(payload).subscribe({
      next: (response) => {
        // console.log('Register success:', response);
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Register failed:', error);
      },
    });
  }
}
