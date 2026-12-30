import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm, NgModel } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';

interface RegisterFormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/**
 * Register page.
 *
 * Sends Full Name, Email and Password to POST /api/auth/register. The API does
 * not return a token, so AuthService logs in with the new password right after.
 * On success the user is taken to /dashboard. The token is saved in
 * sessionStorage, so a refresh in the same tab keeps the login.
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
  };

  showPassword = false;
  showConfirmPassword = false;
  submitted = false;
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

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

  async submit(form: NgForm): Promise<void> {
    this.submitted = true;
    this.errorMessage.set('');
    this.successMessage.set('');

    if (form.invalid || !this.passwordsMatch || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    try {
      const result = await this.auth.register(
        this.form.fullName,
        this.form.email,
        this.form.password,
      );

      if (!result.success) {
        this.errorMessage.set(result.message);
        return;
      }

      this.successMessage.set('Account created. Opening your dashboard...');

      // Small pause so the success message is visible before the dashboard opens.
      await new Promise((resolve) => setTimeout(resolve, 800));
      await this.router.navigate(['/dashboard']);
    } finally {
      this.isLoading.set(false);
    }
  }
}