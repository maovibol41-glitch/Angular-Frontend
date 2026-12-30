import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './service/auth.service';
import { authInterceptor } from './core/Auth/auth.interceptor';
import { apiBaseUrl } from './core/config/api.config';

async function loginAsDara(): Promise<void> {
  const service = TestBed.inject(AuthService);
  const httpMock = TestBed.inject(HttpTestingController);
  const pending = service.login('dara@example.com', 'Test1234!');

  httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush({
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    user: { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
  });

  await pending;
}

describe('Auth routes', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter(routes),
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  async function renderAt(url: string): Promise<ComponentFixture<App>> {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl(url);
    await fixture.whenStable();
    fixture.detectChanges();

    return fixture;
  }

  it('renders the login page at /login', async () => {
    const fixture = await renderAt('/login');

    expect(fixture.nativeElement.querySelector('app-login')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.auth-card')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.layout')?.classList.contains('layout--auth')).toBe(
      true,
    );
  });

  it('renders the register page at /register', async () => {
    const fixture = await renderAt('/register');

    expect(fixture.nativeElement.querySelector('app-register')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.auth-card')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.layout')?.classList.contains('layout--auth')).toBe(
      true,
    );
  });

  it('hides the shell on /login with a query string', async () => {
    const fixture = await renderAt('/login?returnTo=student');

    expect(fixture.nativeElement.querySelector('app-login')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.layout')?.classList.contains('layout--auth')).toBe(
      true,
    );
  });

  it('still renders the student page with the normal shell', async () => {
    const fixture = await renderAt('/student');

    expect(fixture.nativeElement.querySelector('app-student')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.layout')?.classList.contains('layout--auth')).toBe(
      false,
    );
  });

  it('redirects a logged-out user from /dashboard to /login', async () => {
    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);

    expect(router.url).toBe('/login');
    expect(fixture.nativeElement.querySelector('app-login')).toBeTruthy();
  });

  it('allows a logged-in user to open the protected dashboard and shows the name', async () => {
    await loginAsDara();
    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);

    expect(router.url).toBe('/dashboard');
    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Welcome, Dara!');
  });

  it('restores the session from sessionStorage and allows /dashboard after a reload', async () => {
    sessionStorage.setItem(
      'auth_session',
      JSON.stringify({
        token: 'restored-token',
        user: { id: 9, name: 'Restored', email: 'restored@example.com', roles: ['Student'] },
      }),
    );

    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);

    expect(router.url).toBe('/dashboard');
    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Welcome, Restored!');
  });

  it('logout calls the API, clears the session and returns to /login', async () => {
    await loginAsDara();
    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);

    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();

    (fixture.nativeElement.querySelector('.logout-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const logoutRequest = httpMock.expectOne(`${apiBaseUrl}/api/auth/logout`);
    expect(logoutRequest.request.method).toBe('POST');
    expect(logoutRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    logoutRequest.flush({ message: 'Logged out.' }, { status: 200, statusText: 'OK' });

    // The component navigates after the logout promise settles.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();

    expect(router.url).toBe('/login');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem('auth_session')).toBeNull();

    await router.navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/login');
  });
});