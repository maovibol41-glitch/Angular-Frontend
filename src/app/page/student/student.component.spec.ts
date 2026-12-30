import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { StudentComponent } from './student.component';
import { Student } from '../../core/models/student.model';
import { apiBaseUrl } from '../../core/config/api.config';

const LIST_URL = `${apiBaseUrl}/Student`;

const TEST_STUDENTS: Student[] = [
  { id: 1, name: 'Mao Vibol', age: 21, gender: 'Male' },
  { id: 2, name: 'Dara', age: 22, gender: 'Female' },
];

describe('StudentComponent', () => {
  let fixture: ComponentFixture<StudentComponent>;
  let component: StudentComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => httpMock.verify());

  /** First change detection runs ngOnInit and starts GET /Student. */
  function startLoad(): void {
    fixture.detectChanges();
    httpMock.expectOne(LIST_URL).flush(TEST_STUDENTS);
    fixture.detectChanges();
  }

  function fillField(id: string, value: string): void {
    const element = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    element.value = value;
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input'));
    fixture.detectChanges();
  }

  function submitButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('.form-actions .btn-primary') as HTMLButtonElement;
  }

  function clickSubmit(): void {
    submitButton().click();
    fixture.detectChanges();
  }

  it('loads real students from the API and shows a loading state first', () => {
    fixture.detectChanges();

    // While the request is open, the loading text is shown.
    expect(component.loading()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Loading students...');

    const request = httpMock.expectOne(LIST_URL);
    expect(request.request.method).toBe('GET');
    request.flush(TEST_STUDENTS);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.students()).toEqual(TEST_STUDENTS);

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Mao Vibol');
    expect(text).toContain('Dara');
  });

  it('shows an error and a retry button when the list fails', () => {
    fixture.detectChanges();

    httpMock
      .expectOne(LIST_URL)
      .flush({ message: 'boom' }, { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();

    expect(component.listError()).toContain('Server error');
    expect(fixture.nativeElement.textContent).toContain('Server error');

    // Retry loads the list again.
    component.loadStudents();
    fixture.detectChanges();
    httpMock.expectOne(LIST_URL).flush(TEST_STUDENTS);
    fixture.detectChanges();

    expect(component.listError()).toBeNull();
    expect(component.students().length).toBe(2);
  });

  it('shows the empty state when the database has no students', () => {
    fixture.detectChanges();
    httpMock.expectOne(LIST_URL).flush([]);
    fixture.detectChanges();

    expect(component.students()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('No students found.');
  });

  it('creates a student and refreshes the list', () => {
    startLoad();

    fillField('student-name', 'New Student');
    fillField('student-age', '25');
    fillField('student-gender', 'Female');
    expect(submitButton().disabled).toBe(false);

    clickSubmit();

    const post = httpMock.expectOne(LIST_URL);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ name: 'New Student', age: 25, gender: 'Female' });
    post.flush(
      { id: 3, name: 'New Student', age: 25, gender: 'Female' },
      { status: 201, statusText: 'Created' },
    );

    // The list is refreshed after a successful create.
    const refresh = httpMock.expectOne(LIST_URL);
    expect(refresh.request.method).toBe('GET');
    refresh.flush([...TEST_STUDENTS, { id: 3, name: 'New Student', age: 25, gender: 'Female' }]);
    fixture.detectChanges();

    expect(component.students().length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('New Student');
    expect(component.saving()).toBe(false);
    expect(component.formError()).toBeNull();

    // The form is closed/reset after success.
    expect(component.editingId).toBeNull();
    expect((fixture.nativeElement.querySelector('#student-name') as HTMLInputElement).value).toBe('');
  });

  it('updates a student and refreshes the list', () => {
    startLoad();

    // Edit loads the student from GET /Student/{id} before filling the form.
    (fixture.nativeElement.querySelector('.btn-edit') as HTMLButtonElement).click();
    fixture.detectChanges();

    const get = httpMock.expectOne(`${apiBaseUrl}/Student/1`);
    expect(get.request.method).toBe('GET');
    get.flush({ id: 1, name: 'Mao Vibol', age: 30, gender: 'Male' });
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('#student-name') as HTMLInputElement).value).toBe('Mao Vibol');
    expect((fixture.nativeElement.querySelector('#student-age') as HTMLInputElement).value).toBe('30');
  expect((fixture.nativeElement.querySelector('#student-gender') as HTMLSelectElement).value).toBe('Male');

    fillField('student-name', 'Mao Vibol Updated');
    fillField('student-age', '31');
    clickSubmit();

    const put = httpMock.expectOne(`${apiBaseUrl}/Student/1`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'Mao Vibol Updated', age: 31, gender: 'Male' });
    put.flush({ id: 1, name: 'Mao Vibol Updated', age: 31, gender: 'Male' });

    const refresh = httpMock.expectOne(LIST_URL);
    refresh.flush([
      { id: 1, name: 'Mao Vibol Updated', age: 31, gender: 'Male' },
      TEST_STUDENTS[1],
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Mao Vibol Updated');
    expect(component.editingId).toBeNull();
  });

  it('deletes a student and removes the row only after success', () => {
    startLoad();

    (fixture.nativeElement.querySelector('.btn-delete') as HTMLButtonElement).click();
    fixture.detectChanges();

    const del = httpMock.expectOne(`${apiBaseUrl}/Student/1`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(component.students().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Dara');
    expect(fixture.nativeElement.textContent).not.toContain('Mao Vibol');
  });

  it('shows a permission message on 403 and keeps the data unchanged', () => {
    startLoad();

    fillField('student-name', 'New Student');
    fillField('student-age', '25');
    fillField('student-gender', 'Female');
    clickSubmit();

    httpMock.expectOne(LIST_URL).flush(null, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(component.formError()).toContain('permission');
    expect(component.students().length).toBe(2);
    // The form stays open with the typed values so the user can retry.
    expect((fixture.nativeElement.querySelector('#student-name') as HTMLInputElement).value).toBe('New Student');
  });

  it('shows the server validation message on 400', () => {
    startLoad();

    fillField('student-name', 'New Student');
    fillField('student-age', '25');
    fillField('student-gender', 'Female');
    clickSubmit();

    httpMock.expectOne(LIST_URL).flush(
      { errors: { Name: ['Name is required.'] } },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(component.formError()).toBe('Name is required.');
    expect(component.students().length).toBe(2);
  });

  it('does not call the API when the form is empty', () => {
    startLoad();

    component.submitStudent();
    fixture.detectChanges();

    httpMock.expectNone(LIST_URL);
    expect(component.formError()).toContain('Please fill');
  });
});