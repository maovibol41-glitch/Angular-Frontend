import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { authInterceptor } from '../core/Auth/auth.interceptor';
import { apiBaseUrl } from '../core/config/api.config';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const loginResponse = {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    user: { id: 1, fullName: 'Dara', email: 'dara@example.com', roles: ['Admin'] },
  };

  const registerLoginResponse = {
    ...loginResponse,
    user: { id: 2, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  async function flushRegisterThenLogin(): Promise<void> {
    const registerReq = httpMock.expectOne(`${apiBaseUrl}/api/auth/register`);
    expect(registerReq.request.method).toBe('POST');
    expect(registerReq.request.body).toEqual({
      fullName: 'Dara',
      email: 'dara@example.com',
      password: 'Demo1234!',
    });
    registerReq.flush(
      { id: 2, fullName: 'Dara', email: 'dara@example.com', roles: ['Student'] },
      { status: 201, statusText: 'Created' },
    );

    // The login request is issued after the register response is processed.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const loginReq = httpMock.expectOne(`${apiBaseUrl}/api/auth/login`);
    expect(loginReq.request.body).toEqual({
      email: 'dara@example.com',
      password: 'Demo1234!',
    });
    loginReq.flush(registerLoginResponse);
  }

  it('starts logged out with no token or user', () => {
    expect(service.isLoggedIn()).toBeFalsy();
    expect(service.getToken()).toBeNull();
    expect(service.getCurrentUser()).toBeNull();
  });

  it('logs in with the API and keeps the token and user in memory', async () => {
    const pending = service.login('dara@example.com', 'Test1234!');

    const request = httpMock.expectOne(`${apiBaseUrl}/api/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'dara@example.com',
      password: 'Test1234!',
    });

    request.flush(loginResponse);
    const result = await pending;

    expect(result.success).toBeTruthy();
    expect(service.isLoggedIn()).toBeTruthy();
    expect(service.getToken()).toBe('test-access-token');
    expect(service.getCurrentUser()).toEqual({
      id: 1,
      name: 'Dara',
      email: 'dara@example.com',
      roles: ['Admin'],
    });
    expect(service.getCurrentUser()).not.toHaveProperty('password');
  });

  it('shows a message and clears the session on 401', async () => {
    const pending = service.login('dara@example.com', 'Wrong123!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(
      { message: 'Invalid email or password.' },
      { status: 401, statusText: 'Unauthorized' },
    );

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected login to fail');
    }
    expect(result.message).toBe('Email or password is incorrect.');
    expect(service.isLoggedIn()).toBeFalsy();
    expect(service.getToken()).toBeNull();
    expect(service.getCurrentUser()).toBeNull();
  });

  it('shows a server error message on 500', async () => {
    const pending = service.login('dara@example.com', 'Test1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(
      { message: 'Internal server error' },
      { status: 500, statusText: 'Internal Server Error' },
    );

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected login to fail');
    }
    expect(result.message).toBe('Server error. Please try again later.');
  });

  it('shows a connection message when the API cannot be reached', async () => {
    const pending = service.login('dara@example.com', 'Test1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).error(new ProgressEvent('error'));

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected login to fail');
    }
    expect(result.message).toContain('Cannot connect to the API');
  });

  it('registers through the API and logs in automatically', async () => {
    const pending = service.register('Dara', 'dara@example.com', 'Demo1234!');
    await flushRegisterThenLogin();

    const result = await pending;
    expect(result.success).toBeTruthy();
    expect(service.isLoggedIn()).toBeTruthy();
    expect(service.getToken()).toBe('test-access-token');
    expect(service.getCurrentUser()).toEqual({
      id: 2,
      name: 'Dara',
      email: 'dara@example.com',
      roles: ['Student'],
    });
    expect(service.getCurrentUser()).not.toHaveProperty('password');
    expect(JSON.stringify(service.getCurrentUser())).not.toContain('Demo1234!');

    // The session is saved in sessionStorage (one JSON item) and nowhere else.
    expect(sessionStorage.getItem('auth_session')).toContain('test-access-token');
    expect(localStorage.getItem('auth_session')).toBeNull();
    expect(JSON.stringify(sessionStorage)).not.toContain('Demo1234!');
  });

  it('shows the duplicate email message on 409', async () => {
    const pending = service.register('Dara', 'dara@example.com', 'Demo1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/register`).flush(
      { message: 'Email is already registered.' },
      { status: 409, statusText: 'Conflict' },
    );

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected registration to fail');
    }
    expect(result.message).toBe('Email is already registered.');
    expect(service.isLoggedIn()).toBeFalsy();
    expect(service.getToken()).toBeNull();
  });

  it('shows the backend validation message on 400', async () => {
    const pending = service.register('Dara', 'not-an-email', 'Demo1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/register`).flush(
      {
        errors: {
          Email: ['Email is not valid.'],
          Password: ['Password must be at least 8 characters.'],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected registration to fail');
    }
    expect(result.message).toBe('Email is not valid.');
  });

  it('shows a connection message when the API cannot be reached during registration', async () => {
    const pending = service.register('Dara', 'dara@example.com', 'Demo1234!');

    httpMock.expectOne(`${apiBaseUrl}/api/auth/register`).error(new ProgressEvent('error'));

    const result = await pending;
    expect(result.success).toBeFalsy();
    if (result.success) {
      throw new Error('Expected registration to fail');
    }
    expect(result.message).toContain('Cannot connect to the API');
  });

  it('restores the session from sessionStorage on a reload', () => {
    sessionStorage.setItem(
      'auth_session',
      JSON.stringify({
        token: 'restored-token',
        user: { id: 7, name: 'Restored', email: 'restored@example.com', roles: ['Student'] },
      }),
    );

    // Simulate a page reload: throw away the old service and create a new one.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const restored = TestBed.inject(AuthService);

    expect(restored.isLoggedIn()).toBeTruthy();
    expect(restored.getToken()).toBe('restored-token');
    expect(restored.getCurrentUser()).toEqual({
      id: 7,
      name: 'Restored',
      email: 'restored@example.com',
      roles: ['Student'],
    });
  });

  it('clears the token and user on logout', async () => {
    const pendingLogin = service.login('dara@example.com', 'Test1234!');
    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(loginResponse);
    await pendingLogin;

    const pendingLogout = service.logout();
    const request = httpMock.expectOne(`${apiBaseUrl}/api/auth/logout`);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush({ message: 'Logged out.' }, { status: 200, statusText: 'OK' });
    await pendingLogout;

    expect(service.isLoggedIn()).toBeFalsy();
    expect(service.getToken()).toBeNull();
    expect(service.getCurrentUser()).toBeNull();
    expect(sessionStorage.getItem('auth_session')).toBeNull();
  });

  it('clears the session even when the logout API fails', async () => {
    const pendingLogin = service.login('dara@example.com', 'Test1234!');
    httpMock.expectOne(`${apiBaseUrl}/api/auth/login`).flush(loginResponse);
    await pendingLogin;

    const pendingLogout = service.logout();
    httpMock.expectOne(`${apiBaseUrl}/api/auth/logout`).flush(
      { message: 'Token expired' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await pendingLogout;

    expect(service.isLoggedIn()).toBeFalsy();
    expect(service.getToken()).toBeNull();
    expect(sessionStorage.getItem('auth_session')).toBeNull();
  });

  it('does not call the logout API when there is no token', async () => {
    await service.logout();

    httpMock.expectNone(`${apiBaseUrl}/api/auth/logout`);
    expect(service.isLoggedIn()).toBeFalsy();
  });
});