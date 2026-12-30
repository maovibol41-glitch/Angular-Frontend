import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Student } from '../core/models/student.model';
import { apiBaseUrl } from '../core/config/api.config';

/** What the form sends (no id: the server creates it). */
type StudentRequest = Omit<Student, 'id'>;

/**
 * Student API calls.
 *
 * The base URL comes from api.config.ts, so it is written only in one place.
 */
@Injectable({ providedIn: 'root' })
export class StudentService {
  constructor(private readonly http: HttpClient) {}

  /** GET /Student — all students (requires a logged-in user). */
  getStudents(): Observable<Student[]> {
    return this.http.get<Student[]>(`${apiBaseUrl}/Student`);
  }

  /** GET /Student/{id} — one student (used when the Edit button is clicked). */
  getStudentById(id: number): Observable<Student> {
    return this.http.get<Student>(`${apiBaseUrl}/Student/${id}`);
  }

  /** POST /Student — Admin only. */
  createStudent(request: StudentRequest): Observable<Student> {
    return this.http.post<Student>(`${apiBaseUrl}/Student`, request);
  }

  /** PUT /Student/{id} — Admin only. */
  updateStudent(id: number, request: StudentRequest): Observable<Student> {
    return this.http.put<Student>(`${apiBaseUrl}/Student/${id}`, request);
  }

  /** DELETE /Student/{id} — Admin only. Returns 204 No Content on success. */
  deleteStudent(id: number): Observable<void> {
    return this.http.delete<void>(`${apiBaseUrl}/Student/${id}`);
  }
}