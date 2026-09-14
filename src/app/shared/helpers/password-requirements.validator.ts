import { AbstractControl, ValidationErrors } from '@angular/forms';

export interface PasswordRequirementErrors {
  minLength?: boolean;
  uppercase?: boolean;
  lowercase?: boolean;
  digit?: boolean;
  specialChar?: boolean;
}

export function passwordRequirementsValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  if (!value) {
    return null; // Let Validators.required handle the empty case.
  }

  const errors: PasswordRequirementErrors = {};
  if (value.length < 8) errors.minLength = true;
  if (!/[A-Z]/.test(value)) errors.uppercase = true;
  if (!/[a-z]/.test(value)) errors.lowercase = true;
  if (!/[0-9]/.test(value)) errors.digit = true;
  if (!/[^A-Za-z0-9]/.test(value)) errors.specialChar = true;

  return Object.keys(errors).length > 0 ? { passwordRequirements: errors } : null;
}