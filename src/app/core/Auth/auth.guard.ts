import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';

/**
 * Route guard for protected pages.
 *
 * Logged in (token saved in sessionStorage, even after a page reload) -> allow.
 * Not logged in -> send to /login.
 *
 * This only controls the UI. The API still checks the token with [Authorize],
 * so a user cannot reach protected data by guessing URLs.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};