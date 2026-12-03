export interface TeacherEntry {
  /** Stable key scoped to class + teacher + table */
  id: string;
  className: string;
  teacherName: string;
  subjects: string[];
  /** Display table value (e.g., "28", "Elementary - 15", or "TBA") */
  table: string;
  isTableTba: boolean;
}

export interface ClassGroup {
  label: string;
  order: number;
  classes: string[];
}

export interface DirectoryData {
  /** Map of className -> deduplicated TeacherEntry list */
  teachersByClass: Record<string, TeacherEntry[]>;
  /** All unique classes sorted naturally (Grades 4-12, then AP Focus) */
  allClasses: string[];
  /** Classes grouped for optgroup dropdowns */
  classGroups: ClassGroup[];
  /** Total unique teacher-class assignments parsed */
  totalAssignments: number;
  fetchedAt: Date;
}

export interface ChildProfile {
  id: string;
  className: string;
  studentName: string;
}

export interface TeacherProgress {
  done: boolean;
  note: string;
}

export type FilterMode = 'all' | 'remaining' | 'done';
export type SortMode = 'table' | 'subject';

export function getProgressKey(childId: string, teacherId: string): string {
  return `${childId}::${teacherId}`;
}
