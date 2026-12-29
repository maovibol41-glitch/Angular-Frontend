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
 * Login page (UI demo only).
 *
 * Validation uses Angular template-driven forms. On submit the email and
 * password are checked against the accounts kept in AuthService. A successful
 * login navigates to /dashboard; a missing account shows a message with a link
 * to the register page. Nothing is stored and no backend is called.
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
  errorMessage = signal('');
  demoMessage = '';

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /** True when a control should show its error (touched, or after a submit attempt). */
  showError(control: NgModel): boolean {
    return control.invalid === true && (control.touched || this.submitted);
  }

  submit(form: NgForm): void {
    this.submitted = true;
    this.errorMessage.set('');
    this.demoMessage = '';

    if (form.invalid) {
      return;
    }

    const result = this.auth.login(this.form.email, this.form.password);

    if (result === 'ok') {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.errorMessage.set(
      result === 'not-found'
        ? 'Account not found. Please register first.'
        : 'Email or password is incorrect.',
    );
  }

  onForgotPassword(event: Event): void {
    event.preventDefault();
    this.demoMessage = 'Demo: password reset is not connected in this project.';
  }
}