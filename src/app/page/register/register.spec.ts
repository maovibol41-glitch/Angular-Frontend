import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { DashboardComponent } from '../dashboard/dashboard.component';
import { Login } from '../login/login';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let auth: AuthService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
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

    auth.logout();
    await router.navigateByUrl('/register');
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

  function acceptTerms(): void {
    const terms = fixture.nativeElement.querySelector('#register-terms') as HTMLInputElement;
    terms.checked = true;
    terms.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function fillValidForm(): void {
    setInput('register-name', 'Dara');
    setInput('register-email', 'dara@example.com');
    setInput('register-password', 'Demo1234!');
    setInput('register-confirm', 'Demo1234!');
    acceptTerms();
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
    expect(text).toContain('You must accept the Terms and Conditions.');
    expect(auth.isLoggedIn()).toBe(false);
    expect(router.url).toBe('/register');
  });

  it('shows a mismatch error and does not submit when passwords differ', () => {
    setInput('register-name', 'Dara');
    setInput('register-email', 'dara@example.com');
    setInput('register-password', 'Demo1234!');
    setInput('register-confirm', 'Different123');
    acceptTerms();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Passwords do not match.');
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('creates the account, logs in, and opens the dashboard', async () => {
    fillValidForm();

    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.currentUserName()).toBe('Dara');
    expect(auth.currentUserEmail()).toBe('dara@example.com');
    expect(router.url).toBe('/dashboard');
  });

  it('keeps the registered account so the user can log in after logout', async () => {
    fillValidForm();
    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toBe('/dashboard');

    auth.logout();
    expect(auth.isLoggedIn()).toBe(false);

    expect(auth.login('dara@example.com', 'Demo1234!')).toBe('ok');
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('shows an error when the email is already registered', async () => {
    fillValidForm();
    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toBe('/dashboard');

    auth.logout();
    form().dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('An account with this email already exists.');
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