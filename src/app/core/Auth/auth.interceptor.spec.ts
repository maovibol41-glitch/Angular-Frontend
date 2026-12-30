import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../../service/auth.service';
import { apiBaseUrl } from '../config/api.config';

@Component({ selector: 'dummy-page', template: '<p>dummy page</p>' })
class DummyPage {}

describe('authInterceptor', () => {
  let httpMock: HttpTestingController;
  let http: HttpClient;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'dashboard', component: DummyPage },
          { path: 'login', component: DummyPage },
        ]),
      ],
    });

    http = TestBed.inject(HttpClient);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);
    sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  async function loginAs(token = 'test-access-token'): Promise<void> {
    const pending = auth.login('dara@example.com', 'Test1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush({
      accessToken: token,
      refreshToken: 'test-refresh-token',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      user: { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
    });

    await pending;
  }

  async function tick(): Promise<void> {
    // Let the router navigation finish after the interceptor fires.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  it('adds the bearer token to API requests', async () => {
    await loginAs();

    http.get(`${apiBaseUrl}/api/students`).subscribe({ next: () => {}, error: () => {} });

    const request = httpMock.expectOne(`${apiBaseUrl}/api/students`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush([]);
  });

  it('adds no header when there is no token', () => {
    http.get(`${apiBaseUrl}/api/students`).subscribe({ next: () => {}, error: () => {} });

    const request = httpMock.expectOne(`${apiBaseUrl}/api/students`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('does not attach the token to external URLs', async () => {
    await loginAs();

    http.get('https://example.com/api/students').subscribe({ next: () => {}, error: () => {} });

    const request = httpMock.expectOne('https://example.com/api/students');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('does not change the request body or other headers', async () => {
    await loginAs();

    http.post(`${apiBaseUrl}/api/students`, { name: 'Dara' }).subscribe({
      next: () => {},
      error: () => {},
    });

    const request = httpMock.expectOne(`${apiBaseUrl}/api/students`);
    expect(request.request.body).toEqual({ name: 'Dara' });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush({});
  });

  it('clears the session and redirects to /login on 401', async () => {
    await loginAs();
    await router.navigateByUrl('/dashboard');

    http.get(`${apiBaseUrl}/api/students`).subscribe({ next: () => {}, error: () => {} });

    httpMock
      .expectOne(`${apiBaseUrl}/api/students`)
      .flush({ message: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

    await tick();

    expect(auth.isLoggedIn()).toBeFalsy();
    expect(auth.getToken()).toBeNull();
    expect(sessionStorage.getItem('auth_session')).toBeNull();
    expect(router.url).toBe('/login');
  });

  it('keeps the session on 403 (permission, not an expired token)', async () => {
    await loginAs();
    await router.navigateByUrl('/dashboard');

    http.get(`${apiBaseUrl}/api/students`).subscribe({ next: () => {}, error: () => {} });

    httpMock
      .expectOne(`${apiBaseUrl}/api/students`)
      .flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    await tick();

    expect(auth.isLoggedIn()).toBeTruthy();
    expect(router.url).toBe('/dashboard');
  });

  it('does not redirect on 401 from the login endpoint', async () => {
    await router.navigateByUrl('/dashboard');

    http.post(`${apiBaseUrl}/api/auth/login`, { email: 'a@b.com', password: 'wrong' }).subscribe({
      next: () => {},
      error: () => {},
    });

    httpMock
      .expectOne(`${apiBaseUrl}/api/auth/login`)
      .flush({ message: 'Invalid' }, { status: 401, statusText: 'Unauthorized' });

    await tick();

    // Login shows its own inline message; the interceptor must not redirect.
    expect(router.url).toBe('/dashboard');
  });
});