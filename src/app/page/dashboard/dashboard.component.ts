import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';

/**
 * Dashboard (home page).
 *
 * Login state lives in AuthService (sessionStorage). Logout calls the API,
 * clears the local session and returns to /login.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  async logout(): Promise<void> {
    // AuthService.logout() calls the API and clears the token/local state
    // even if the API call fails. Then we always go to the login page.
    await this.auth.logout();
    await this.router.navigate(['/login']);
  }
}