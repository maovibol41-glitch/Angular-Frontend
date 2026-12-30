import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { apiBaseUrl } from '../core/config/api.config';

/** What we need from the logged-in user (the API calls it fullName). */
type AuthUser = {
  id: number;
  name: string;
  email: string;
  roles: string[];
};

/** The user object returned by /api/auth/register and /api/auth/login. */
type UserProfile = {
  id: number;
  fullName: string;
  email: string;
  roles: string[];
};

/** The login response from the API. */
type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserProfile;
};

type AuthResult =
  | { success: true }
  | { success: false; message: string };

/** What we keep in sessionStorage: the token + public user data. Nothing else. */
type StoredSession = {
  token: string;
  user: AuthUser;
};

/** The only key used in sessionStorage. One item, easy to inspect and clear. */
const SESSION_KEY = 'auth_session';

/**
 * Reads the saved session. Returns null when there is nothing saved or the
 * JSON is broken (for example from an older version of the app).
 */
function readStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<StoredSession> | null;

    if (!parsed || typeof parsed.token !== 'string' || !parsed.user) {
      return null;
    }

    return { token: parsed.token, user: parsed.user };
  } catch {
    // Broken data must never stop the app from starting.
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

/** The API sends fullName; the dashboard reads name. One mapping, in one place. */
function toAuthUser(profile: UserProfile): AuthUser {
  return {
    id: profile.id,
    name: profile.fullName,
    email: profile.email,
    roles: profile.roles ?? [],
  };
}

/**
 * Authentication with the ASP.NET Core API.
 *
 * The access token and the user are kept in sessionStorage, so logging in and
 * then pressing F5 in the SAME tab still shows the dashboard. sessionStorage is
 * per tab and is cleared when the tab is closed.
 *
 * The password is never stored. The refresh token is also not stored in this
 * phase (the backend has it, but the frontend does not need it yet).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  // Read the saved session once, when the service is created (app start / reload).
  private readonly savedSession = readStoredSession();

  private readonly token = signal<string | null>(this.savedSession?.token ?? null);
  private readonly currentUser = signal<AuthUser | null>(this.savedSession?.user ?? null);
  private readonly loggedIn = signal(this.savedSession !== null);

  readonly currentUser$ = this.currentUser.asReadonly();
  readonly isLoggedIn$ = this.loggedIn.asReadonly();

  constructor(private readonly http: HttpClient) {}

  /** Synchronous check used by the route guard. */
  isLoggedIn(): boolean {
    return this.loggedIn();
  }

  /** The access token, or null. Used by the HTTP interceptor. */
  getToken(): string | null {
    return this.token();
  }

  /** The logged-in user, or null. */
  getCurrentUser(): AuthUser | null {
    return this.currentUser();
  }

  /** Name shown on the dashboard, or null when logged out. */
  currentUserName(): string | null {
    return this.currentUser()?.name ?? null;
  }

  /** Email shown on the dashboard, or null when logged out. */
  currentUserEmail(): string | null {
    return this.currentUser()?.email ?? null;
  }

  /**
   * Sends the email/password to POST /api/auth/login.
   * On success, saves the access token and user in sessionStorage.
   */
  async login(email: string, password: string): Promise<AuthResult> {
    try {
      const response = await firstValueFrom(
        this.http.post<LoginResponse>(`${apiBaseUrl}/api/auth/login`, { email, password }),
      );

      this.setSession(response);
      return { success: true };
    } catch (error) {
      this.clearSession();
      return { success: false, message: this.getErrorMessage(error, 'login') };
    }
  }

  /**
   * Creates the account with POST /api/auth/register, then logs in with the new
   * email/password. The register response contains user information only, no
   * token, so the login call is what creates the session.
   *
   * The confirm password is never sent: the caller only passes the password.
   */
  async register(name: string, email: string, password: string): Promise<AuthResult> {
    let registered = false;

    try {
      await firstValueFrom(
        this.http.post<UserProfile>(`${apiBaseUrl}/api/auth/register`, {
          fullName: name,
          email,
          password,
        }),
      );
      registered = true;

      // The register API returns no token, so log in now.
      const response = await firstValueFrom(
        this.http.post<LoginResponse>(`${apiBaseUrl}/api/auth/login`, { email, password }),
      );

      this.setSession(response);
      return { success: true };
    } catch (error) {
      this.clearSession();

      if (registered) {
        return {
          success: false,
          message: 'Your account was created, but automatic login failed. Please log in.',
        };
      }

      return { success: false, message: this.getErrorMessage(error, 'register') };
    }
  }

  /**
   * Calls POST /api/auth/logout, then clears the local session.
   *
   * The access token is sent by the HTTP interceptor in the Authorization
   * header. The API call is allowed to fail (expired token, offline, server
   * error): the local session is cleared either way, so the user is never
   * left logged in after clicking Logout.
   */
  async logout(): Promise<void> {
    const token = this.getToken();

    try {
      if (token) {
        await firstValueFrom(this.http.post<void>(`${apiBaseUrl}/api/auth/logout`, null));
      }
    } catch {
      // Ignore: clearing the local session happens in the finally block.
    } finally {
      this.clearSession();
    }
  }

  /** Clears the token, the user and the saved sessionStorage entry. */
  clearSession(): void {
    this.token.set(null);
    this.currentUser.set(null);
    this.loggedIn.set(false);
    sessionStorage.removeItem(SESSION_KEY);
  }

  private setSession(response: LoginResponse): void {
    const user = toAuthUser(response.user);

    this.token.set(response.accessToken);
    this.currentUser.set(user);
    this.loggedIn.set(true);

    // One small JSON object: token + public user data. No password, no refresh token.
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: response.accessToken, user }));
  }

  private getErrorMessage(error: unknown, context: 'login' | 'register'): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Something went wrong. Please try again.';
    }

    if (error.status === 0) {
      return 'Cannot connect to the API. Check that the ASP.NET API is running and that CORS allows http://localhost:4200.';
    }

    if (error.status === 400) {
      // ASP.NET returns field messages like { errors: { Email: ["Email is not valid."] } }.
      const validationMessage = this.getFirstMessage(error.error?.errors);
      if (validationMessage) {
        return validationMessage;
      }

      return context === 'register'
        ? 'Please check your details. Email must be valid and the password must be at least 8 characters.'
        : 'Invalid request. Please check your email and password.';
    }

    if (error.status === 401) {
      return context === 'register'
        ? 'You are not allowed to register. Please try again.'
        : 'Email or password is incorrect.';
    }

    if (error.status === 403) {
      return context === 'register'
        ? 'You are not allowed to register. Please try again.'
        : 'You do not have permission to sign in.';
    }

    if (error.status === 409) {
      return context === 'register'
        ? this.getServerMessage(error) ?? 'An account with this email already exists.'
        : 'This action conflicts with the current state. Please try again.';
    }

    if (error.status === 500) {
      return context === 'register'
        ? 'Server error while creating the account. Please try again later.'
        : 'Server error. Please try again later.';
    }

    return context === 'register'
      ? 'Registration failed. Please try again.'
      : 'Login failed. Please try again.';
  }

  /** Reads the first message from an ASP.NET validation error object. */
  private getFirstMessage(errors: unknown): string | null {
    if (!errors || typeof errors !== 'object') {
      return null;
    }

    const first = Object.values(errors as Record<string, unknown>)[0];
    const message = Array.isArray(first) ? first[0] : first;

    return typeof message === 'string' && message.length > 0 ? message : null;
  }

  /** Reads the { message } body used by the API for 409/500 responses. */
  private getServerMessage(error: HttpErrorResponse): string | null {
    const body = error.error as { message?: string } | null;

    return typeof body?.message === 'string' && body.message.length > 0 ? body.message : null;
  }
}