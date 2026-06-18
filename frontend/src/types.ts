/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'STUDENT';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface Student {
  id: string;
  user_id: string;
  section_id: string;
  usn: string;
  batch_year: string;
  semester: number;
  created_at: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  department_id: string;
  designation: string;
  is_hod: boolean;
  is_active: boolean;
  created_at: string;
}

export interface Principal {
  id: string;
  user_id: string;
  created_at: string;
}

export interface Admin {
  id: string;
  user_id: string;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface Section {
  id: string;
  department_id: string;
  semester: number;
  name: string;
  capacity: number;
  created_at: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  type: 'CORE' | 'ELECTIVE';
  created_at: string;
}

export interface DepartmentSubject {
  id: string;
  department_id: string;
  subject_id: string;
  semester: number;
  is_default: boolean;
  created_at: string;
}

export interface AcademicYear {
  id: string;
  year_name: string; // e.g., "2025-26"
  start_date: string;
  end_date: string;
  is_current: boolean;
}

export interface SemesterOffering {
  id: string;
  dept_subject_id: string;
  academic_year_id: string;
  is_active: boolean;
  activated_by: string; // teacher_id (HOD)
  created_at: string;
}

export interface TeachingAssignment {
  id: string;
  teacher_id: string;
  offering_id: string; // links to SemesterOffering
  section_id: string;
  academic_year_id: string;
  created_at: string;
}

export interface ClassSession {
  id: string;
  assignment_id: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  hours: number;
  topic: string;
  created_by: string; // teacher_id
  created_at: string;
}

export interface Attendance {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  remarks: string | null;
  modified_by: string | null; // teacher_id
  modified_at: string | null;
}

export interface AttendanceSummary {
  id: string;
  student_id: string;
  subject_id: string;
  academic_year_id: string;
  semester: number; // to support looking at specific sem
  classes_conducted: number;
  classes_attended: number;
  percentage: number;
  status: 'ELIGIBLE' | 'SHORTAGE';
  created_at: string;
}

export interface AttendanceAudit {
  id: string;
  attendance_id: string;
  old_status: AttendanceStatus | 'NONE';
  new_status: AttendanceStatus;
  changed_by: string; // teacher_id
  changed_at: string;
  reason: string | null;
}
