import { Component, inject } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router } from '@angular/router';

import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {

  private fb = inject(FormBuilder);

  private authService = inject(AuthService);

  private router = inject(Router);

  isLoading = false;

  errorMessage = '';

  loginForm = this.fb.nonNullable.group({

    email: [
      '',
      [Validators.required, Validators.email]
    ],

    password: [
      '',
      [Validators.required]
    ]

  });

  ngOnInit(){
    // console.log('value', this.loginForm.value);
    
    this.loginForm.setValue({
      email: "admin@test.com",
      password: 'Frontend@123'
    })
    // this.loginForm.controls.email.setValue('abcss');

    // this.loginForm.patchValue({
    //   email: "abcd"
    // })
  }

  onLogin(): void {
    if (this.loginForm.invalid || this.isLoading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.errorMessage = '';

    const { email, password } =
      this.loginForm.getRawValue();

    this.authService.login(email, password)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({

        next: response => {

          console.log('Login successful');

          this.router.navigate(['/dashboard']);

        },

        error: error => {

          this.errorMessage =
            error.error?.message || 'Login failed';

        }

      });

  }

}