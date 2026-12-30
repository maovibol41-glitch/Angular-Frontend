import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { apiBaseUrl } from '../../core/config/api.config';
import { DashboardComponent } from '../dashboard/dashboard.component';
import { Login } from '../login/login';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let auth: AuthService;
  let router: Router;
  let httpMock: HttpTestingController;

  const loginResponse = {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    user: { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Login },
          { path: 'register', component: Register },
          { path: 'dashboard', component: DashboardComponent },
        ]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);

    auth.clearSession();
    await router.navigateByUrl('/register');
    await fixture.whenStable();
  });

  afterEach(() => httpMock.verify());

  function form(): HTMLFormElement {
    return fixture.nativeElement.querySelector('form') as HTMLFormElement;
  }

  function setInput(id: string, value: string): void {
    const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function fillValidForm(): void {
    setInput('register-name', 'Dara');
    setInput('register-email', 'dara@example.com');
    setInput('register-password', 'Demo1234!');
    setInput('register-confirm', 'Demo1234!');
  }

  async function flushRegisterAndLogin(): Promise<void> {
    const registerReq = httpMock.expectOne(`${apiBaseUrl}/api/auth/register`);
    expect(registerReq.request.method).toBe('POST');
    expect(registerReq.request.body).toEqual({
      fullName: 'Dara',
      email: 'dara@example.com',
      password: 'Demo1234!',
    });
    registerReq.flush(
      { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
      { status: 201, statusText: 'Created' },
    );

    // The login request is issued after the register response is processed.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const loginReq = httpMock.expectOne(`${apiBaseUrl}/api/auth/login`);
    expect(loginReq.request.body).toEqual({
      email: 'dara@example.com',
      password: 'Demo1234!',
    });
    loginReq.flush(loginResponse);
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows all validation errors when an empty form is submitted', () => {
    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.submitted).toBe(true);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Full name is required.');
    expect(text).toContain('Email is required.');
    expect(text).toContain('Password is required.');
    expect(text).toContain('Please confirm your password.');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/register');
  });

  it('shows a mismatch error and does not submit when passwords differ', () => {
    setInput('register-name', 'Dara');
    setInput('register-email', 'dara@example.com');
    setInput('register-password', 'Demo1234!');
    setInput('register-confirm', 'Different123');

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Passwords do not match.');
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('shows the loading state and disables the button while requesting', async () => {
    fillValidForm();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Creating account');

    await flushRegisterAndLogin();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(router.url).toBe('/dashboard');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.currentUserName()).toBe('Dara');
    expect(auth.currentUserEmail()).toBe('dara@example.com');
    expect(auth.getCurrentUser()?.roles).toEqual(['Student']);
  });

  it('creates the account, logs in, and opens the dashboard', async () => {
    fillValidForm();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    await flushRegisterAndLogin();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.currentUserName()).toBe('Dara');
    expect(auth.currentUserEmail()).toBe('dara@example.com');
    expect(auth.getCurrentUser()?.roles).toEqual(['Student']);
    expect(router.url).toBe('/dashboard');
  });

  it('clears the session on logout', async () => {
    fillValidForm();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    await flushRegisterAndLogin();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(router.url).toBe('/dashboard');

    const pendingLogout = auth.logout();
    httpMock
      .expectOne(`${apiBaseUrl}/api/auth/logout`)
      .flush({ message: 'Logged out.' }, { status: 200, statusText: 'OK' });
    await pendingLogout;

    expect(auth.isLoggedIn()).toBeFalsy();
    expect(auth.getCurrentUser()).toBeNull();
    expect(sessionStorage.getItem('auth_session')).toBeNull();
  });

  it('shows the duplicate email error and does not log in', async () => {
    fillValidForm();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    httpMock
      .expectOne(`${apiBaseUrl}/api/auth/register`)
      .flush({ message: 'Email is already registered.' }, { status: 409, statusText: 'Conflict' });

    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(component.errorMessage()).toBe('Email is already registered.');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/register');
  });

  it('shows the backend validation message on 400', async () => {
    setInput('register-name', 'Dara'.padEnd(101, 'X'));
    setInput('register-email', 'dara@example.com');
    setInput('register-password', 'Demo1234!');
    setInput('register-confirm', 'Demo1234!');

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    httpMock
      .expectOne(`${apiBaseUrl}/api/auth/register`)
      .flush(
        {
          errors: {
            FullName: [
              'The field FullName must be a string with a maximum length of 100.',
            ],
          },
        },
        { status: 400, statusText: 'Bad Request' },
      );

    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(component.errorMessage()).toContain('maximum length');
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('toggles both password fields', () => {
    const actions = fixture.nativeElement.querySelectorAll('.input-action');

    (actions[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('#register-password') as HTMLInputElement).type,
    ).toBe('text');

    (actions[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('#register-confirm') as HTMLInputElement).type,
    ).toBe('text');
  });
});