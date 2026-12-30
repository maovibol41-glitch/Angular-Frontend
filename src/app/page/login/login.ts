import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm, NgModel } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';

interface LoginFormData {
  email: string;
  password: string;
  remember: boolean;
}

/**
 * Login page.
 *
 * Validation uses Angular template-driven forms. On submit the email and
 * password are sent to POST /api/auth/login. Success navigates to /dashboard;
 * failure stays on this page with an error message.
 */
@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  form: LoginFormData = {
    email: '',
    password: '',
    remember: false,
  };

  showPassword = false;
  submitted = false;
  isLoading = signal(false);
  errorMessage = signal('');
  demoMessage = '';

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /** True when a control should show its error (touched, or after a submit attempt). */
  showError(control: NgModel): boolean {return control.invalid === true && (control.touched || this.submitted);}

  async submit(form: NgForm): Promise<void> {
    this.submitted = true;
    this.errorMessage.set('');
    this.demoMessage = '';

    if (form.invalid || this.isLoading()) {return;}

    this.isLoading.set(true);

    try {
      const result = await this.auth.login(this.form.email, this.form.password);

      if (result.success) {
        await this.router.navigate(['/dashboard']);
        return;
      }

      this.errorMessage.set(result.message);
    } finally {
      this.isLoading.set(false);
    }
  }

  onForgotPassword(event: Event): void {
    event.preventDefault();
    this.demoMessage = 'Demo: password reset is not connected in this project.';
  }
}