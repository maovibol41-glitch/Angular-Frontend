import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FooterComponent } from './layout/footer/footer.component';
import { HeaderComponent } from './layout/header/header.component';
import { SidebarComponent } from './layout/sidebar/sidebar.component';

/**
 * Root component and application shell.
 *
 * It owns the layout (header, sidebar, footer) and renders the page that
 * matches the current URL through <router-outlet />.
 *
 * On the login and register pages the app navigation is hidden so the auth
 * pages can use a full-screen centered card.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, SidebarComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);

  readonly isAuthPage = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event) => {
        this.isAuthPage.set(this.isAuthRoute(event.urlAfterRedirects));
      });

    // Set the first URL before the first navigation finishes, so there is no
    // flash of the sidebar on a direct /login or /register load.
    this.isAuthPage.set(this.isAuthRoute(this.router.url));
  }

  private isAuthRoute(url: string): boolean {
    // Ignore query parameters and hashes so /login?from=x still counts as auth.
    const path = url.split('?')[0].split('#')[0];
    return path === '/login' || path === '/register';
  }
}