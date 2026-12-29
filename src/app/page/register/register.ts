import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm, NgModel } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';

interface RegisterFormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

/**
 * Register page (UI demo only).
 *
 * Validation uses Angular template-driven forms, including the confirm-password
 * check. A valid form creates the account in AuthService, marks the user as
 * logged in, and navigates straight to /dashboard. Nothing is written to
 * localStorage or sessionStorage.
 */
@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  form: RegisterFormData = {
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  };

  showPassword = false;
  showConfirmPassword = false;
  submitted = false;
  errorMessage = signal('');

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  /** True when the two password fields contain the same value. */
  get passwordsMatch(): boolean {
    return this.form.password === this.form.confirmPassword;
  }

  /** True when a control should show its error (touched, or after a submit attempt). */
  showError(control: NgModel): boolean {
    return control.invalid === true && (control.touched || this.submitted);
  }

  submit(form: NgForm): void {
    this.submitted = true;
    this.errorMessage.set('');

    if (form.invalid || !this.passwordsMatch) {
      return;
    }

    const created = this.auth.register(
      this.form.fullName,
      this.form.email,
      this.form.password,
    );

    if (!created) {
      this.errorMessage.set('An account with this email already exists.');
      return;
    }

    this.router.navigate(['/dashboard']);
  }
}