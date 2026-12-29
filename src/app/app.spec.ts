import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { DashboardComponent } from './page/dashboard/dashboard.component';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './service/auth.service';

describe('App shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the header, sidebar and footer', () => {
    const fixture = TestBed.createComponent(App);
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('app-header')).toBeTruthy();
    expect(compiled.querySelector('app-sidebar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
  });

  it('should render the dashboard route through the outlet when logged in', async () => {
    // Registering also logs the user in, so the dashboard guard allows /.
    TestBed.inject(AuthService).register('Dara', 'dara@example.com', 'Demo1234!');

    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/dashboard');
    expect(fixture.nativeElement.querySelector('app-dashboard')).toBeTruthy();
  });
});

describe('DashboardComponent', () => {
  it('should render its heading', async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Dashboard');
  });

  it('shows the logged-in user name', async () => {
      await TestBed.configureTestingModule({
        imports: [DashboardComponent],
      }).compileComponents();

      TestBed.inject(AuthService).register('Dara', 'dara@example.com', 'Demo1234!');

      const fixture = TestBed.createComponent(DashboardComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Welcome, Dara!');
    });
});