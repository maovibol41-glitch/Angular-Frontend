import { Routes } from '@angular/router';
import { SimplePageComponent } from './page/simple-page/simple-page.component';
import { StudentComponent } from './page/student/student.component';
import { authGuard } from './core/Auth/auth.guard';
import { DashboardComponent } from './page/dashboard/dashboard.component';
import { Login } from './page/login/login';
import { Register } from './page/register/register';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'monitor', component: SimplePageComponent, data: { title: 'Monitor' } },
  { path: 'workplace', component: SimplePageComponent, data: { title: 'Workplace' } },
  { path: 'basic-form', component: SimplePageComponent, data: { title: 'Basic Form' } },
  { path: 'student', component: StudentComponent },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  // Unknown URLs go to the dashboard; the guard sends logged-out users to /login.
  { path: '**', redirectTo: 'dashboard', pathMatch: 'full' },
];