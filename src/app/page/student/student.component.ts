import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Student } from '../../core/models/student.model';

@Component({
  selector: 'app-student',
  imports: [FormsModule],
  templateUrl: './student.component.html',
  styleUrl: './student.component.scss'
})
export class StudentComponent {

  students: Student[] = [
    { id: 1, name: 'Vibol', age: 20, gender: 'Male' },
    { id: 2, name: 'Dara', age: 21, gender: 'Male' },
    { id: 3, name: 'Sokha', age: 22, gender: 'Female' }
  ];

  // Form data
  studentForm: Student = this.emptyStudent();

  // Check Add or Edit mode
  editingId: number | null = null;

  // Create empty Student
  emptyStudent(): Student {
    return {
      id: 0,
      name: '',
      age: 18,
      gender: ''
    };
  }

  // Get next ID
  getNextId(): number {
    if (this.students.length === 0) {
      return 1;
    }

    const maxId = Math.max(
      ...this.students.map(student => student.id)
    );

    return maxId + 1;
  }

  // Add or Update
  submitStudent(): void {

    if (
      !this.studentForm.name.trim() || !this.studentForm.gender || this.studentForm.age < 1 || this.studentForm.age > 200
    ) {return;}

    if (this.editingId === null) {

      const newStudent: Student = {
        ...this.studentForm,
        id: this.getNextId()
      };

      this.students = [...this.students, newStudent];

    } else {

      const updatedStudent: Student = {
        ...this.studentForm,
        id: this.editingId
      };

      this.students = this.students.map(student => student.id === this.editingId ? updatedStudent: student
      );
    }

    this.resetForm();
  }

  // Edit Student
  edit(student: Student): void {
    this.editingId = student.id;

    this.studentForm = { ...student };
  }

  // Delete Student
  remove(student: Student): void {
    const confirmed = confirm(
      `Are you sure you want to delete ${student.name}?`
    );

    if (confirmed) {
      this.students = this.students.filter(
        item => item.id !== student.id
      );

      if (this.editingId === student.id) {
        this.resetForm();
      }
    }
  }

  // Reset Form
  resetForm(): void {
    this.editingId = null;
    this.studentForm = this.emptyStudent();
  }
}