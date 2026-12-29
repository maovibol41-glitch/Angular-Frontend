import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { DashboardComponent } from '../dashboard/dashboard.component';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let auth: AuthService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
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

    auth.logout();
    await router.navigateByUrl('/login');
    await fixture.whenStable();
  });

  function form(): HTMLFormElement {
    return fixture.nativeElement.querySelector('form') as HTMLFormElement;
  }

  function setInput(id: string, value: string): void {
    const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows validation errors when an empty form is submitted', () => {
    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.submitted).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Email is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
    expect(component.errorMessage()).toBe('');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/login');
  });

  it('shows the register link message when the account does not exist', () => {
    setInput('login-email', 'nobody@example.com');
    setInput('login-password', 'Demo1234!');

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Account not found. Please register first.');
    expect(fixture.nativeElement.textContent).toContain(
      'Account not found. Please register first.',
    );
    expect(fixture.nativeElement.querySelector('.alert-link')?.getAttribute('href')).toBe('/register');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/login');
  });

  it('shows a message when the password is wrong', () => {
    auth.register('Dara', 'dara@example.com', 'Demo1234!');
    auth.logout();

    setInput('login-email', 'dara@example.com');
    setInput('login-password', 'Wrong123!');

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Email or password is incorrect.');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/login');
  });

  it('logs in and opens the dashboard with correct credentials', async () => {
    auth.register('Dara', 'dara@example.com', 'Demo1234!');
    auth.logout();

    setInput('login-email', 'dara@example.com');
    setInput('login-password', 'Demo1234!');

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.currentUserName()).toBe('Dara');
    expect(router.url).toBe('/dashboard');
  });

  it('toggles the password visibility', () => {
    const password = fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    expect(password.type).toBe('password');

    (fixture.nativeElement.querySelector('.input-action') as HTMLButtonElement).click();
    fixture.detectChanges();

    const passwordAfter = fixture.nativeElement.querySelector(
      '#login-password',
    ) as HTMLInputElement;
    expect(passwordAfter.type).toBe('text');
    expect(component.showPassword).toBe(true);
  });
});