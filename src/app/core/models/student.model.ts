/**
 * A student record.
 *
 * Kept in its own file (instead of inside a component) so a future students
 * page and its service can both import it without circular imports.
 */
export interface Student {
  id: number;
  name: string;
  age: number;
  gender: string;
}