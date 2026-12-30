import { Component, ElementRef, OnInit, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Student } from '../../core/models/student.model';
import { StudentService } from '../../service/student.service';

/**
 * Students page.
 *
 * Phase 6: loads the real students from the API when the page opens.
 * Phase 7: add / update / delete through the same API.
 *
 * The form is the existing popover form. The list is refreshed after every
 * successful write, and a row is removed only after the DELETE succeeds.
 */
@Component({
  selector: 'app-student',
  imports: [FormsModule],
  templateUrl: './student.component.html',
  styleUrl: './student.component.scss',
})
export class StudentComponent implements OnInit {
  private readonly studentService = inject(StudentService);

  @ViewChild('studentFormPopover') private popover?: HTMLElement;
  @ViewChild('nameInput') private nameInput?: ElementRef<HTMLInputElement>;
  @ViewChild('ageInput') private ageInput?: ElementRef<HTMLInputElement>;
  @ViewChild('genderSelect') private genderSelect?: ElementRef<HTMLSelectElement>;

  students = signal<Student[]>([]);
  loading = signal(false);
  listError = signal<string | null>(null);
  formError = signal<string | null>(null);
  saving = signal(false);
  submitted = false;

  // Form data
  studentForm: Student = this.emptyStudent();

  // Check Add or Edit mode
  editingId: number | null = null;

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.loading.set(true);
    this.listError.set(null);

    this.studentService.getStudents().subscribe({
      next: (students) => {
        this.students.set(students);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.listError.set(this.getErrorMessage(error, 'load'));
        this.loading.set(false);
      },
    });
  }

  /** Add or update, depending on whether editingId is set. */
  submitStudent(): void {
    if (this.saving()) {
      return;
    }

    const name = this.studentForm.name.trim();
    const age = this.studentForm.age;
    const gender = this.studentForm.gender;

    if (!name || !gender || age < 1 || age > 200) {
      this.submitted = true;
      this.formError.set('Please fill the name, choose a gender and use an age between 1 and 200.');
      return;
    }

    const request = { name, age, gender };
    const editingId = this.editingId;

    this.saving.set(true);
    this.formError.set(null);

    const call =
      editingId === null
        ? this.studentService.createStudent(request)
        : this.studentService.updateStudent(editingId, request);

    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForm();
        this.loadStudents();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(this.getErrorMessage(error, editingId === null ? 'create' : 'update'));
      },
    });
  }

  /** Edit: load the fresh student from the API, then fill the form. */
  edit(student: Student): void {
    this.formError.set(null);

    this.studentService.getStudentById(student.id).subscribe({
      next: (data) => {
        this.editingId = data.id;
        this.studentForm = { ...data };
        this.syncFormInputs();
      },
      error: (error: unknown) => {
        this.formError.set(this.getErrorMessage(error, 'load'));
      },
    });
  }

  /** Delete: ask first, call the API, remove the row only on success. */
  remove(student: Student): void {
    const confirmed = confirm(`Are you sure you want to delete ${student.name}?`);

    if (!confirmed) {
      return;
    }

    this.formError.set(null);

    this.studentService.deleteStudent(student.id).subscribe({
      next: () => {
        this.students.update((list) => list.filter((item) => item.id !== student.id));

        if (this.editingId === student.id) {
          this.closeForm();
        }
      },
      error: (error: unknown) => {
        this.formError.set(this.getErrorMessage(error, 'delete'));
      },
    });
  }

  resetForm(): void {
    this.editingId = null;
    this.studentForm = this.emptyStudent();
    this.formError.set(null);
    this.submitted = false;
    this.syncFormInputs();
  }

  private syncFormInputs(): void {
    // The popover can reset the inputs when it opens, so the values are
    // written directly here as well as through the [value] bindings.
    const name = this.nameInput?.nativeElement;
    const age = this.ageInput?.nativeElement;
    const gender = this.genderSelect?.nativeElement;
    if (name) name.value = this.studentForm.name;
    if (age) age.value = String(this.studentForm.age);
    if (gender) gender.value = this.studentForm.gender;
  }

  private closeForm(): void {
    this.resetForm();
    this.popover?.hidePopover?.();
  }

  /** Create empty Student (used when the form is opened for Add). */
  emptyStudent(): Student {
    return {
      id: 0,
      name: '',
      age: 18,
      gender: '',
    };
  }

  private getErrorMessage(
    error: unknown,
    action: 'load' | 'create' | 'update' | 'delete',
  ): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Something went wrong. Please try again.';
    }

    if (error.status === 0) {
      return 'Cannot connect to the server. Check that the ASP.NET API is running.';
    }

    if (error.status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    if (error.status === 403) {
      return 'You do not have permission to do this. Only Admin users can create, update, or delete students.';
    }

    if (error.status === 404) {
      return 'The student was not found. It may have been deleted by someone else.';
    }

    if (error.status === 409) {
      return this.getServerMessage(error) ?? 'This data conflicts with the current state. Please try again.';
    }

    if (error.status === 500) {
      return 'Server error. Please try again later.';
    }

    if (error.status === 400) {
      return (
        this.getFirstMessage(error.error?.errors) ??
        'Please check your details. The server rejected the data.'
      );
    }

    return action === 'load'
      ? 'Could not load students. Please try again.'
      : 'Could not save the student. Please try again.';
  }

  /** Reads the first message from an ASP.NET validation error object. */
  private getFirstMessage(errors: unknown): string | null {
    if (!errors || typeof errors !== 'object') {
      return null;
    }

    const first = Object.values(errors as Record<string, unknown>)[0];
    const message = Array.isArray(first) ? first[0] : first;

    return typeof message === 'string' && message.length > 0 ? message : null;
  }

  /** Reads the { message } body used by the API for 404/409 responses. */
  private getServerMessage(error: HttpErrorResponse): string | null {
    const body = error.error as { message?: string } | null;

    return typeof body?.message === 'string' && body.message.length > 0 ? body.message : null;
  }
}