import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('starts logged out', () => {
    expect(service.isLoggedIn()).toBe(false);
    expect(service.isLoggedIn$()).toBe(false);
    expect(service.currentUserName()).toBeNull();
  });

  it('registers an account and logs the user in', () => {
    expect(service.register('Dara', 'dara@example.com', 'Demo1234!')).toBe(true);
    expect(service.isLoggedIn()).toBe(true);
    expect(service.isLoggedIn$()).toBe(true);
    expect(service.currentUserName()).toBe('Dara');
    expect(service.currentUserEmail()).toBe('dara@example.com');
  });

  it('rejects a duplicate email (ignoring case) without changing the password', () => {
    service.register('Dara', 'dara@example.com', 'Demo1234!');
    service.logout();

    expect(service.register('Other', 'DARA@Example.com', 'Other123!')).toBe(false);
    expect(service.isLoggedIn()).toBe(false);

    // The original password still works.
    expect(service.login('dara@example.com', 'Demo1234!')).toBe('ok');
  });

  it('returns not-found for an unknown email and wrong-password for a bad password', () => {
    expect(service.login('nobody@example.com', 'Demo1234!')).toBe('not-found');

    service.register('Dara', 'dara@example.com', 'Demo1234!');

    expect(service.login('dara@example.com', 'Wrong123!')).toBe('wrong-password');
    expect(service.isLoggedIn()).toBe(false);
  });

  it('logs out but keeps the account so the user can log in again', () => {
    service.register('Dara', 'dara@example.com', 'Demo1234!');
    service.logout();

    expect(service.isLoggedIn()).toBe(false);
    expect(service.currentUserName()).toBeNull();

    expect(service.login('dara@example.com', 'Demo1234!')).toBe('ok');
    expect(service.isLoggedIn()).toBe(true);
  });
});