import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { apiBaseUrl } from '../config/api.config';
import { AuthService } from '../../service/auth.service';

/** Auth endpoints that have their own error handling in the component/service. */
const AUTH_ENDPOINTS = ['/api/auth/login', '/api/auth/register', '/api/auth/logout'];

/**
 * Adds "Authorization: Bearer <token>" to requests to our own API.
 *
 * - The token comes from AuthService (sessionStorage).
 * - No token means no header: public calls stay unchanged.
 * - External URLs (other domains) never get the token.
 * - The request body and the other headers are untouched (req.clone).
 *
 * On 401 the token is dead, so the session is cleared and the user is sent to
 * /login. 403 is NOT handled here: it means "you are logged in but not allowed",
 * which is a permission problem, not an expired token.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.getToken();
  const isOurApi = req.url.startsWith(apiBaseUrl);

  if (!token || !isOurApi) {
    return next(req);
  }

  const request = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });

  return next(request).pipe(
    catchError((error: unknown) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;
      const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) => req.url.includes(endpoint));

      if (isUnauthorized && !isAuthEndpoint) {
        // Invalid/expired token: drop it and go to the login page.
        auth.clearSession();

        // Already on /login? Do not navigate again (avoid a redirect loop).
        if (router.url !== '/login') {
          router.navigate(['/login']);
        }
      }

      return throwError(() => error);
    }),
  );
};