import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { Login } from './login';
import { DashboardComponent } from '../dashboard/dashboard.component';
import { AuthService } from '../../service/auth.service';
import { apiBaseUrl } from '../../core/config/api.config';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let auth: AuthService;
  let router: Router;
  let httpMock: HttpTestingController;

  const loginResponse = {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    user: { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Admin'] },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Login },
          { path: 'dashboard', component: DashboardComponent },
        ]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);

    await router.navigateByUrl('/login');
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  function form() {
    return fixture.nativeElement.querySelector('form') as HTMLFormElement;
  }

  function emailInput() {
    return fixture.nativeElement.querySelector('#login-email') as HTMLInputElement;
  }

  function passwordInput() {
    return fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
  }

  function submitButton() {
    return fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
  }

  function fillAndSubmit(email: string, password: string) {
    emailInput().value = email;
    emailInput().dispatchEvent(new Event('input'));
    passwordInput().value = password;
    passwordInput().dispatchEvent(new Event('input'));
    fixture.detectChanges();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  }

  it('validates empty fields without calling the API', () => {
    fillAndSubmit('', '');
    fixture.detectChanges();

    expect(component.submitted).toBeTruthy();
    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBeGreaterThan(0);
    httpMock.expectNone(`${apiBaseUrl}/api/auth/login`);
    expect(component.isLoading()).toBeFalsy();
  });

  it('shows a loading state and navigates to the dashboard on success', async () => {
    fillAndSubmit('dara@example.com', 'Test1234!');
    fixture.detectChanges();

    expect(component.isLoading()).toBeTruthy();
    expect(submitButton().disabled).toBeTruthy();
    expect(submitButton().textContent).toContain('Signing in');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(loginResponse);
    await settle();

    expect(router.url).toBe('/dashboard');
    expect(auth.isLoggedIn()).toBeTruthy();
    expect(auth.getToken()).toBe('test-access-token');
    expect(auth.getCurrentUser()?.name).toBe('Dara');
    expect(auth.getCurrentUser()).not.toHaveProperty('password');
    expect(component.isLoading()).toBeFalsy();
  });

  it('does not send a second request while loading', async () => {
    fillAndSubmit('dara@example.com', 'Test1234!');
    fixture.detectChanges();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const requests = httpMock.match(`${apiBaseUrl}/api/auth/login`);
    expect(requests.length).toBe(1);

    requests[0].flush(loginResponse);
    await settle();
  });

  it('shows an incorrect email/password message on 401', async () => {
    fillAndSubmit('dara@example.com', 'Wrong123!');
    fixture.detectChanges();

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(
      { message: 'Invalid email or password.' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await settle();

    expect(component.errorMessage()).toBe('Email or password is incorrect.');
    expect(router.url).toBe('/login');
    expect(auth.isLoggedIn()).toBeFalsy();
    expect(auth.getToken()).toBeNull();
  });

  it('shows a permission message on 403', async () => {
    fillAndSubmit('dara@example.com', 'Test1234!');
    fixture.detectChanges();

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(
      { message: 'Forbidden' },
      { status: 403, statusText: 'Forbidden' },
    );
    await settle();

    expect(component.errorMessage()).toBe('You do not have permission to sign in.');
    expect(router.url).toBe('/login');
    expect(auth.isLoggedIn()).toBeFalsy();
  });

  it('shows a server error message on 500', async () => {
    fillAndSubmit('dara@example.com', 'Test1234!');
    fixture.detectChanges();

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(
      { message: 'Internal server error' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    await settle();

    expect(component.errorMessage()).toBe('Server error. Please try again later.');
    expect(router.url).toBe('/login');
    expect(auth.isLoggedIn()).toBeFalsy();
  });

  it('shows a connection message when the API is unreachable', async () => {
    fillAndSubmit('dara@example.com', 'Test1234!');
    fixture.detectChanges();

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).error(new ProgressEvent('error'));
    await settle();

    expect(component.errorMessage()).toContain('Cannot connect to the API');
    expect(router.url).toBe('/login');
    expect(auth.isLoggedIn()).toBeFalsy();
  });
});