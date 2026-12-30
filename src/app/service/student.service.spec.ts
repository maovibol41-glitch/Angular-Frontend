import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { StudentService } from './student.service';
import { apiBaseUrl } from '../core/config/api.config';

describe('StudentService', () => {
  let service: StudentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StudentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getStudents calls GET /Student', () => {
    let result: unknown;

    service.getStudents().subscribe((data) => (result = data));

    const request = httpMock.expectOne(`${apiBaseUrl}/Student`);
    expect(request.request.method).toBe('GET');
    request.flush([{ id: 1, name: 'Dara', age: 21, gender: 'Male' }]);

    expect(result).toEqual([{ id: 1, name: 'Dara', age: 21, gender: 'Male' }]);
  });

  it('getStudentById calls GET /Student/{id}', () => {
    let result: unknown;

    service.getStudentById(7).subscribe((data) => (result = data));

    const request = httpMock.expectOne(`${apiBaseUrl}/Student/7`);
    expect(request.request.method).toBe('GET');
    request.flush({ id: 7, name: 'Sokha', age: 22, gender: 'Female' });

    expect(result).toEqual({ id: 7, name: 'Sokha', age: 22, gender: 'Female' });
  });

  it('createStudent calls POST /Student with name, age and gender', () => {
    service.createStudent({ name: 'New', age: 20, gender: 'Male' }).subscribe();

    const request = httpMock.expectOne(`${apiBaseUrl}/Student`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'New', age: 20, gender: 'Male' });
    request.flush({ id: 3, name: 'New', age: 20, gender: 'Male' }, { status: 201, statusText: 'Created' });
  });

  it('updateStudent calls PUT /Student/{id}', () => {
    service.updateStudent(4, { name: 'Updated', age: 21, gender: 'Female' }).subscribe();

    const request = httpMock.expectOne(`${apiBaseUrl}/Student/4`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ name: 'Updated', age: 21, gender: 'Female' });
    request.flush({ id: 4, name: 'Updated', age: 21, gender: 'Female' });
  });

  it('deleteStudent calls DELETE /Student/{id}', () => {
    service.deleteStudent(4).subscribe();

    const request = httpMock.expectOne(`${apiBaseUrl}/Student/4`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});