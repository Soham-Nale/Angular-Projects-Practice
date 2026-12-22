import { AbstractControl, ValidationErrors } from '@angular/forms';

export function employeeNameValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || !value) return null;
  if (!value.trim()) return { whitespace: true };
  return /\d/.test(value) ? { invalidName: true } : null;
}
