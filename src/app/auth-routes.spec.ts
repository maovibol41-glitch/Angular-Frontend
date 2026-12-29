import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './service/auth.service';

describe('Auth routes', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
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
    TestBed.inject(AuthService).register('Dara', 'dara@example.com', 'Demo1234!');
    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);

    expect(router.url).toBe('/dashboard');
    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Welcome, Dara!');
  });

  it('logout clears the demo state and returns to /login', async () => {
    TestBed.inject(AuthService).register('Dara', 'dara@example.com', 'Demo1234!');
    const fixture = await renderAt('/dashboard');
    const router = TestBed.inject(Router);

    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();

    (fixture.nativeElement.querySelector('.logout-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toBe('/login');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);

    await router.navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/login');
  });
});