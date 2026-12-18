import { AbstractControl, ValidationErrors } from '@angular/forms';

export function passwordValidator(
  control: AbstractControl
): ValidationErrors | null {

  const value = control.value as string;

  if (!value) {
    return null;
  }

  const hasUpperCase = /[A-Z]/.test(value);
  const hasNumber = /[0-9]/.test(value);
  const hasSpecialChar = /[!@#$%^&*]/.test(value);

  const isValid =
    hasUpperCase &&
    hasNumber &&
    hasSpecialChar;

  return isValid ? null : { passwordStrength: true };
}