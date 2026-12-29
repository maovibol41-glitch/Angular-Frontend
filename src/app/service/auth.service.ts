import { Injectable, signal } from '@angular/core';

/** A demo account held only in memory. */
type Account = {
  name: string;
  email: string;
  password: string;
};

/** Result of a login check, so the page can show the right message. */
type LoginResult = 'ok' | 'not-found' | 'wrong-password';

/**
 * Demo-only authentication.
 *
 * Accounts live in a Map for the lifetime of the page. A browser refresh
 * clears them, and nothing is written to localStorage or sessionStorage.
 * This is a learning demo, not real authentication.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly accounts = new Map<string, Account>();
  private readonly currentUser = signal<Account | null>(null);
  private readonly loggedIn = signal(false);

  /** Reactive state for templates. */
  readonly currentUser$ = this.currentUser.asReadonly();
  readonly isLoggedIn$ = this.loggedIn.asReadonly();

  /** Synchronous check used by the route guard. */
  isLoggedIn(): boolean {
    return this.loggedIn();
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
   * Creates a demo account and logs the new user in.
   * Returns false when the email is already registered.
   */
  register(fullName: string, email: string, password: string): boolean {
    const trimmedEmail = email.trim();
    const key = trimmedEmail.toLowerCase();

    if (this.accounts.has(key)) {
      return false;
    }

    const account: Account = {
      name: fullName.trim(),
      email: trimmedEmail,
      password,
    };

    this.accounts.set(key, account);
    this.currentUser.set(account);
    this.loggedIn.set(true);

    return true;
  }

  /** Checks the email and password, then logs the user in when they match. */
  login(email: string, password: string): LoginResult {
    const account = this.accounts.get(email.trim().toLowerCase());

    if (!account) {
      this.clearSession();
      return 'not-found';
    }

    if (account.password !== password) {
      this.clearSession();
      return 'wrong-password';
    }

    this.currentUser.set(account);
    this.loggedIn.set(true);

    return 'ok';
  }

  /** Clears the session. The account stays in memory so the user can log in again. */
  logout(): void {
    this.clearSession();
  }

  private clearSession(): void {
    this.currentUser.set(null);
    this.loggedIn.set(false);
  }
}