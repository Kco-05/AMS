/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  User,
  Student,
  Teacher,
  Department,
  Section,
  Subject,
  DepartmentSubject,
  AcademicYear,
  SemesterOffering,
  TeachingAssignment,
  ClassSession,
  Attendance,
  AttendanceAudit,
  AttendanceSummary
} from './types';

// Academic Years
export const mockAcademicYears: AcademicYear[] = [
  { id: 'ay_1', year_name: '2024-25', start_date: '2024-08-01', end_date: '2025-05-31', is_current: false },
  { id: 'ay_2', year_name: '2025-26', start_date: '2025-08-01', end_date: '2026-05-31', is_current: true }
];

// Departments
export const mockDepartments: Department[] = [
  { id: 'dept_cse', name: 'Computer Science & Engineering', code: 'CSE', created_at: '2020-01-01' },
  { id: 'dept_ece', name: 'Electronics & Communication Engineering', code: 'ECE', created_at: '2020-01-01' },
  { id: 'dept_me', name: 'Mechanical Engineering', code: 'ME', created_at: '2021-01-01' }
];

// Sections
export const mockSections: Section[] = [
  // CSE - Semester 6
  { id: 'sec_cse_6a', department_id: 'dept_cse', semester: 6, name: 'Sec A', capacity: 3, created_at: '2025-01-10' },
  { id: 'sec_cse_6b', department_id: 'dept_cse', semester: 6, name: 'Sec B', capacity: 3, created_at: '2025-01-10' },
  // CSE - Semester 5 (Previous sem)
  { id: 'sec_cse_5a', department_id: 'dept_cse', semester: 5, name: 'Sec A', capacity: 3, created_at: '2024-08-10' },
  // ECE - Semester 6
  { id: 'sec_ece_6a', department_id: 'dept_ece', semester: 6, name: 'Sec A', capacity: 3, created_at: '2025-01-10' }
];

// Subjects
export const mockSubjects: Subject[] = [
  // CSE
  { id: 'sub_cn', code: 'CS601', name: 'Computer Networks', credits: 4, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_wt', code: 'CS602', name: 'Web Technology', credits: 4, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_se', code: 'CS603', name: 'Software Engineering', credits: 3, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_ai', code: 'CS611', name: 'Artificial Intelligence', credits: 3, type: 'ELECTIVE', created_at: '2023-01-01' },
  { id: 'sub_cc', code: 'CS612', name: 'Cloud Computing', credits: 3, type: 'ELECTIVE', created_at: '2023-01-01' },
  
  // CSE - Semester 5 Subjects (for previous sem)
  { id: 'sub_dbms', code: 'CS501', name: 'Database Management Systems', credits: 4, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_os', code: 'CS502', name: 'Operating Systems', credits: 4, type: 'CORE', created_at: '2023-01-01' },

  // ECE
  { id: 'sub_dsp', code: 'EC601', name: 'Digital Signal Processing', credits: 4, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_vlsi', code: 'EC602', name: 'VLSI Design', credits: 4, type: 'CORE', created_at: '2023-01-01' },
  { id: 'sub_iot', code: 'EC611', name: 'Internet of Things', credits: 3, type: 'ELECTIVE', created_at: '2023-01-01' }
];

// DepartmentSubjects (What is offered default/core or elective on specific department and semester)
export const mockDepartmentSubjects: DepartmentSubject[] = [
  // CSE Sem 6
  { id: 'ds_cn', department_id: 'dept_cse', subject_id: 'sub_cn', semester: 6, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_wt', department_id: 'dept_cse', subject_id: 'sub_wt', semester: 6, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_se', department_id: 'dept_cse', subject_id: 'sub_se', semester: 6, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_ai', department_id: 'dept_cse', subject_id: 'sub_ai', semester: 6, is_default: false, created_at: '2024-01-01' },
  { id: 'ds_cc', department_id: 'dept_cse', subject_id: 'sub_cc', semester: 6, is_default: false, created_at: '2024-01-01' },

  // CSE Sem 5
  { id: 'ds_dbms', department_id: 'dept_cse', subject_id: 'sub_dbms', semester: 5, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_os', department_id: 'dept_cse', subject_id: 'sub_os', semester: 5, is_default: true, created_at: '2024-01-01' },

  // ECE Sem 6
  { id: 'ds_dsp', department_id: 'dept_ece', subject_id: 'sub_dsp', semester: 6, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_vlsi', department_id: 'dept_ece', subject_id: 'sub_vlsi', semester: 6, is_default: true, created_at: '2024-01-01' },
  { id: 'ds_iot', department_id: 'dept_ece', subject_id: 'sub_iot', semester: 6, is_default: false, created_at: '2024-01-01' }
];

// Users
export const mockUsers: User[] = [
  // Admin
  { id: 'u_admin', name: 'Gagan K. (Admin)', email: 'admin@nitk.edu.in', role: 'ADMIN', is_active: true, created_at: '2025-01-01' },
  
  // Principal
  { id: 'u_principal', name: 'Dr. Shivakumar S.', email: 'principal@nitk.edu.in', role: 'PRINCIPAL', is_active: true, created_at: '2025-01-01' },
  
  // Teachers
  { id: 'u_anand', name: 'Dr. Anand Kumar (HOD)', email: 'anand.cse@nitk.edu.in', role: 'TEACHER', is_active: true, created_at: '2025-01-01' }, // Will be HOD
  { id: 'u_rajesh', name: 'Prof. Rajesh Hegde', email: 'rajesh.cse@nitk.edu.in', role: 'TEACHER', is_active: true, created_at: '2025-01-01' },
  { id: 'u_priya', name: 'Dr. Priya Sharma (HOD)', email: 'priya.ece@nitk.edu.in', role: 'TEACHER', is_active: true, created_at: '2025-01-01' }, // ECE HOD
  
  // Students
  { id: 'u_rahul', name: 'Rahul Kumar (Self)', email: 'rahul.cs21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' },
  { id: 'u_anjali', name: 'Anjali Rao', email: 'anjali.cs21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' },
  { id: 'u_manoj', name: 'Manoj Hegde', email: 'manoj.cs21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' },
  { id: 'u_sneha', name: 'Sneha Patil', email: 'sneha.cs21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' },
  { id: 'u_vikram', name: 'Vikram Singh', email: 'vikram.ec21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' },
  { id: 'u_kiran', name: 'Kiran G.', email: 'kiran.ec21@nitk.edu.in', role: 'STUDENT', is_active: true, created_at: '2025-01-01' }
];

// Teachers mapping
export const mockTeachers: Teacher[] = [
  { id: 't_anand', user_id: 'u_anand', department_id: 'dept_cse', designation: 'Professor & HOD', is_hod: true, is_active: true, created_at: '2025-01-01' },
  { id: 't_rajesh', user_id: 'u_rajesh', department_id: 'dept_cse', designation: 'Assistant Professor', is_hod: false, is_active: true, created_at: '2025-01-01' },
  { id: 't_priya', user_id: 'u_priya', department_id: 'dept_ece', designation: 'Professor & HOD', is_hod: true, is_active: true, created_at: '2025-01-01' }
];

// Students mapping
export const mockStudents: Student[] = [
  { id: 's_rahul', user_id: 'u_rahul', section_id: 'sec_cse_6a', usn: '1NT21CS045', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' },
  { id: 's_anjali', user_id: 'u_anjali', section_id: 'sec_cse_6a', usn: '1NT21CS012', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' },
  { id: 's_manoj', user_id: 'u_manoj', section_id: 'sec_cse_6b', usn: '1NT21CS034', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' },
  { id: 's_sneha', user_id: 'u_sneha', section_id: 'sec_cse_6b', usn: '1NT21CS058', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' },
  
  // ECE Student
  { id: 's_vikram', user_id: 'u_vikram', section_id: 'sec_ece_6a', usn: '1NT21EC089', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' },
  { id: 's_kiran', user_id: 'u_kiran', section_id: 'sec_ece_6a', usn: '1NT21EC035', batch_year: '2021-25', semester: 6, created_at: '2025-01-01' }
];

// Semester Offerings (Activating subjects for CSE and ECE in current Academic Year ay_2)
export const mockSemesterOfferings: SemesterOffering[] = [
  // CSE core
  { id: 'so_cn', dept_subject_id: 'ds_cn', academic_year_id: 'ay_2', is_active: true, activated_by: 't_anand', created_at: '2025-08-15' },
  { id: 'so_wt', dept_subject_id: 'ds_wt', academic_year_id: 'ay_2', is_active: true, activated_by: 't_anand', created_at: '2025-08-15' },
  { id: 'so_se', dept_subject_id: 'ds_se', academic_year_id: 'ay_2', is_active: true, activated_by: 't_anand', created_at: '2025-08-15' },
  // CSE electives
  { id: 'so_ai', dept_subject_id: 'ds_ai', academic_year_id: 'ay_2', is_active: true, activated_by: 't_anand', created_at: '2025-08-20' }, // activated elective
  { id: 'so_cc', dept_subject_id: 'ds_cc', academic_year_id: 'ay_2', is_active: false, activated_by: 't_anand', created_at: '2025-08-20' }, // deactivated elective

  // ECE core
  { id: 'so_dsp', dept_subject_id: 'ds_dsp', academic_year_id: 'ay_2', is_active: true, activated_by: 't_priya', created_at: '2025-08-15' },
  { id: 'so_vlsi', dept_subject_id: 'ds_vlsi', academic_year_id: 'ay_2', is_active: true, activated_by: 't_priya', created_at: '2025-08-15' },
  { id: 'so_iot', dept_subject_id: 'ds_iot', academic_year_id: 'ay_2', is_active: true, activated_by: 't_priya', created_at: '2025-08-20' }
];

// Teaching Assignments (Mapping Teacher & Offering & Section)
export const mockTeachingAssignments: TeachingAssignment[] = [
  // Prof. Rajesh Hegde teaches Computer Networks (CS601) to Sec A (both Rahul and Anjali are there)
  { id: 'ta_rajesh_cn', teacher_id: 't_rajesh', offering_id: 'so_cn', section_id: 'sec_cse_6a', academic_year_id: 'ay_2', created_at: '2025-08-22' },
  // Dr. Anand Kumar teaches Web Technology (CS602) to Sec A
  { id: 'ta_anand_wt', teacher_id: 't_anand', offering_id: 'so_wt', section_id: 'sec_cse_6a', academic_year_id: 'ay_2', created_at: '2025-08-22' },
  // Prof. Rajesh Hegde ALSO teaches Web Tech (CS602) to Sec B
  { id: 'ta_rajesh_wt_b', teacher_id: 't_rajesh', offering_id: 'so_wt', section_id: 'sec_cse_6b', academic_year_id: 'ay_2', created_at: '2025-08-22' },
  // Dr. Anand Kumar teaches Software Engineering (CS603) to Sec A
  { id: 'ta_anand_se', teacher_id: 't_anand', offering_id: 'so_se', section_id: 'sec_cse_6a', academic_year_id: 'ay_2', created_at: '2025-08-22' },
  // Dr. Anand Kumar teaches Artificial Intelligence (CS611) Elective to Sec A
  { id: 'ta_anand_ai', teacher_id: 't_anand', offering_id: 'so_ai', section_id: 'sec_cse_6a', academic_year_id: 'ay_2', created_at: '2025-08-22' },

  // ECE Assignments
  { id: 'ta_priya_dsp', teacher_id: 't_priya', offering_id: 'so_dsp', section_id: 'sec_ece_6a', academic_year_id: 'ay_2', created_at: '2025-08-22' }
];

// Prepopulated Class Sessions
export const mockClassSessions: ClassSession[] = [
  // Computer Networks (ta_rajesh_cn, CS601, Sec A) sessions
  { id: 'sess_cn_1', assignment_id: 'ta_rajesh_cn', date: '2026-06-01', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'Introduction to OSI Model', created_by: 't_rajesh', created_at: '2026-06-01 10:05' },
  { id: 'sess_cn_2', assignment_id: 'ta_rajesh_cn', date: '2026-06-03', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'Physical Layer and Cables', created_by: 't_rajesh', created_at: '2026-06-03 10:02' },
  { id: 'sess_cn_3', assignment_id: 'ta_rajesh_cn', date: '2026-06-05', start_time: '09:00', end_time: '11:00', hours: 2, topic: 'Data Link Layer & Framing', created_by: 't_rajesh', created_at: '2026-06-05 11:10' },
  { id: 'sess_cn_4', assignment_id: 'ta_rajesh_cn', date: '2026-06-08', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'Error Detection & CRC Cyclic Codes', created_by: 't_rajesh', created_at: '2026-06-08 10:01' },
  { id: 'sess_cn_5', assignment_id: 'ta_rajesh_cn', date: '2026-06-10', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'Flow Control & Sliding Windows', created_by: 't_rajesh', created_at: '2026-06-10 10:05' },
  { id: 'sess_cn_6', assignment_id: 'ta_rajesh_cn', date: '2026-06-12', start_time: '09:00', end_time: '11:00', hours: 2, topic: 'Medium Access Sublayer & ALOHA', created_by: 't_rajesh', created_at: '2026-06-12 11:03' },
  { id: 'sess_cn_7', assignment_id: 'ta_rajesh_cn', date: '2026-06-15', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'CSMA/CD Router configuration', created_by: 't_rajesh', created_at: '2026-06-15 10:00' },
  { id: 'sess_cn_8', assignment_id: 'ta_rajesh_cn', date: '2026-06-17', start_time: '09:00', end_time: '10:00', hours: 1, topic: 'Review of Router Protocols', created_by: 't_rajesh', created_at: '2026-06-17 10:01' },

  // Web Technology (ta_anand_wt, CS602, Sec A) sessions
  { id: 'sess_wt_1', assignment_id: 'ta_anand_wt', date: '2026-06-02', start_time: '10:30', end_time: '11:30', hours: 1, topic: 'HTTP protocol basics & HTML5 tags', created_by: 't_anand', created_at: '2026-06-02 11:35' },
  { id: 'sess_wt_2', assignment_id: 'ta_anand_wt', date: '2026-06-04', start_time: '10:30', end_time: '11:30', hours: 1, topic: 'CSS Flexbox and Responsive layout', created_by: 't_anand', created_at: '2026-06-04 11:32' },
  { id: 'sess_wt_3', assignment_id: 'ta_anand_wt', date: '2026-06-09', start_time: '10:30', end_time: '11:30', hours: 1, topic: 'JavaScript ES6 features and DOM API', created_by: 't_anand', created_at: '2026-06-09 11:31' },
  { id: 'sess_wt_4', assignment_id: 'ta_anand_wt', date: '2026-06-11', start_time: '10:30', end_time: '12:30', hours: 2, topic: 'React Components, Props & Hooks', created_by: 't_anand', created_at: '2026-06-11 12:35' },
  { id: 'sess_wt_5', assignment_id: 'ta_anand_wt', date: '2026-06-16', start_time: '10:30', end_time: '11:30', hours: 1, topic: 'Interacting with APIs and Fetching', created_by: 't_anand', created_at: '2026-06-16 11:31' },

  // Software Engineering (ta_anand_se, CS603, Sec A) sessions
  { id: 'sess_se_1', assignment_id: 'ta_anand_se', date: '2026-06-02', start_time: '14:00', end_time: '15:00', hours: 1, topic: 'Software Development Life Cycle Models', created_by: 't_anand', created_at: '2026-06-02 15:05' },
  { id: 'sess_se_2', assignment_id: 'ta_anand_se', date: '2026-06-05', start_time: '14:00', end_time: '15:00', hours: 1, topic: 'Agile Methodology and Scrum principles', created_by: 't_anand', created_at: '2026-06-05 15:01' },
  { id: 'sess_se_3', assignment_id: 'ta_anand_se', date: '2026-06-12', start_time: '14:00', end_time: '15:00', hours: 1, topic: 'Requirements Gathering and SRS creation', created_by: 't_anand', created_at: '2026-06-12 15:02' },
  
  // AI Elective (ta_anand_ai, CS611, Sec A) sessions
  { id: 'sess_ai_1', assignment_id: 'ta_anand_ai', date: '2026-06-08', start_time: '11:30', end_time: '12:30', hours: 1, topic: 'Uninformed Search Algorithms', created_by: 't_anand', created_at: '2026-06-08 12:40' },
  { id: 'sess_ai_2', assignment_id: 'ta_anand_ai', date: '2026-06-15', start_time: '11:30', end_time: '13:30', hours: 2, topic: 'A* Search and Heuristics', created_by: 't_anand', created_at: '2026-06-15 13:35' }
];

// Attendance Records 
// We are mapping attendance for student 1 (s_rahul) and student 2 (s_anjali) in Sec A
// We want to make CSE Rahul absent on key days so his calendar shows his absence.
// Total Sessions:
// CN: 8 sessions (sess_cn_1 to sess_cn_8)
// WT: 5 sessions (sess_wt_1 to sess_wt_5)
// SE: 3 sessions (sess_se_1 to sess_se_3)
// AI: 2 sessions (sess_ai_1 to sess_ai_2)

export const mockAttendance: Attendance[] = [
  // --- SESSION 1: CN (2026-06-01) ---
  { id: 'att_1_1', session_id: 'sess_cn_1', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_1_2', session_id: 'sess_cn_1', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SESSION 2: CN (2026-06-03) ---
  { id: 'att_2_1', session_id: 'sess_cn_2', student_id: 's_rahul', status: 'ABSENT', remarks: 'Sick leave', modified_by: null, modified_at: null }, // ABSENT RAHUL
  { id: 'att_2_2', session_id: 'sess_cn_2', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SESSION 3: CN (2026-06-05) ---
  { id: 'att_3_1', session_id: 'sess_cn_3', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_3_2', session_id: 'sess_cn_3', student_id: 's_anjali', status: 'LATE', remarks: 'Traffic delay', modified_by: null, modified_at: null },

  // --- SESSION 4: CN (2026-06-08) ---
  { id: 'att_4_1', session_id: 'sess_cn_4', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_4_2', session_id: 'sess_cn_4', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SESSION 5: CN (2026-06-10) ---
  { id: 'att_5_1', session_id: 'sess_cn_5', student_id: 's_rahul', status: 'ABSENT', remarks: 'Train delayed', modified_by: null, modified_at: null }, // ABSENT RAHUL
  { id: 'att_5_2', session_id: 'sess_cn_5', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SESSION 6: CN (2026-06-12) ---
  { id: 'att_6_1', session_id: 'sess_cn_6', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_6_2', session_id: 'sess_cn_6', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SESSION 7: CN (2026-06-15) ---
  { id: 'att_7_1', session_id: 'sess_cn_7', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_7_2', session_id: 'sess_cn_7', student_id: 's_anjali', status: 'EXCUSED', remarks: 'Sports competition', modified_by: null, modified_at: null },

  // --- SESSION 8: CN (2026-06-17) ---
  { id: 'att_8_1', session_id: 'sess_cn_8', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_8_2', session_id: 'sess_cn_8', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },


  // --- WT SESSION 1 (2026-06-02) ---
  { id: 'att_wt1_1', session_id: 'sess_wt_1', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_wt1_2', session_id: 'sess_wt_1', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- WT SESSION 2 (2026-06-04) ---
  { id: 'att_wt2_1', session_id: 'sess_wt_2', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_wt2_2', session_id: 'sess_wt_2', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- WT SESSION 3 (2026-06-09) ---
  { id: 'att_wt3_1', session_id: 'sess_wt_3', student_id: 's_rahul', status: 'ABSENT', remarks: 'Fever', modified_by: null, modified_at: null }, // ABSENT RAHUL
  { id: 'att_wt3_2', session_id: 'sess_wt_3', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- WT SESSION 4 (2026-06-11) ---
  { id: 'att_wt4_1', session_id: 'sess_wt_4', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_wt4_2', session_id: 'sess_wt_4', student_id: 's_anjali', status: 'ABSENT', remarks: 'No show', modified_by: null, modified_at: null },

  // --- WT SESSION 5 (2026-06-16) ---
  { id: 'att_wt5_1', session_id: 'sess_wt_5', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_wt5_2', session_id: 'sess_wt_5', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },


  // --- SE SESSION 1 (2026-06-02) ---
  { id: 'att_se1_1', session_id: 'sess_se_1', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_se1_2', session_id: 'sess_se_1', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SE SESSION 2 (2026-06-05) ---
  { id: 'att_se2_1', session_id: 'sess_se_2', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_se2_2', session_id: 'sess_se_2', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- SE SESSION 3 (2026-06-12) ---
  { id: 'att_se3_1', session_id: 'sess_se_3', student_id: 's_rahul', status: 'ABSENT', remarks: 'Missed bus', modified_by: null, modified_at: null }, // ABSENT RAHUL
  { id: 'att_se3_2', session_id: 'sess_se_3', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },


  // --- AI SESSION 1 (2026-06-08) ---
  { id: 'att_ai1_1', session_id: 'sess_ai_1', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_ai1_2', session_id: 'sess_ai_1', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },

  // --- AI SESSION 2 (2026-06-15) ---
  { id: 'att_ai2_1', session_id: 'sess_ai_2', student_id: 's_rahul', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null },
  { id: 'att_ai2_2', session_id: 'sess_ai_2', student_id: 's_anjali', status: 'PRESENT', remarks: null, modified_by: null, modified_at: null }
];

// Audit Trails (Teacher modified some records)
export const mockAttendanceAudits: AttendanceAudit[] = [
  {
    id: 'audit_1',
    attendance_id: 'att_3_2',
    old_status: 'ABSENT',
    new_status: 'LATE',
    changed_by: 't_rajesh',
    changed_at: '2026-06-05 14:32',
    reason: 'Student arrived 15 mins late with permission slip.'
  }
];

// Historical Semester Attendance Summary for previous semesters (e.g. Sem 5 in Academic Year ay_1)
// Let's create an elegant read-only database of previous semesters for students so we can satisfy the criteria:
// "student should be able to look at his attendance data of current sem and previous sems(the final sheet)"
export const mockHistoricalSummariesCount = 6;
export const mockHistoricalSummaries: AttendanceSummary[] = [
  // Rahul Kumar - Previous Sem 5 Summaries (ay_1, 2024-25)
  {
    id: 'hs_rahul_dbms',
    student_id: 's_rahul',
    subject_id: 'sub_dbms',
    academic_year_id: 'ay_1',
    semester: 5,
    classes_conducted: 40,
    classes_attended: 36,
    percentage: 90.00,
    status: 'ELIGIBLE',
    created_at: '2025-05-30'
  },
  {
    id: 'hs_rahul_os',
    student_id: 's_rahul',
    subject_id: 'sub_os',
    academic_year_id: 'ay_1',
    semester: 5,
    classes_conducted: 45,
    classes_attended: 31,
    percentage: 68.88,
    status: 'SHORTAGE', // An example of previous shortage so they see what it looks like!
    created_at: '2025-05-30'
  },

  // Anjali Rao - Previous Sem 5 Summaries (ay_1)
  {
    id: 'hs_anjali_dbms',
    student_id: 's_anjali',
    subject_id: 'sub_dbms',
    academic_year_id: 'ay_1',
    semester: 5,
    classes_conducted: 40,
    classes_attended: 38,
    percentage: 95.00,
    status: 'ELIGIBLE',
    created_at: '2025-05-30'
  },
  {
    id: 'hs_anjali_os',
    student_id: 's_anjali',
    subject_id: 'sub_os',
    academic_year_id: 'ay_1',
    semester: 5,
    classes_conducted: 45,
    classes_attended: 41,
    percentage: 91.11,
    status: 'ELIGIBLE',
    created_at: '2025-05-30'
  }
];

// Helper to calculate attendance stats for a student for the current semester
export function calculateCurrentSummaries(
  studentId: string, 
  students: Student[], 
  sessions: ClassSession[], 
  attendance: Attendance[], 
  assignments: TeachingAssignment[],
  offerings: SemesterOffering[],
  deptSubjects: DepartmentSubject[],
  subjects: Subject[]
): AttendanceSummary[] {
  const student = students.find(s => s.id === studentId);
  if (!student) return [];

  // Find all subjects offered for CSE and ECE in Sem 6
  // We'll search for active SemesterOfferings corresponding to this student's department and semester (Sem 6)
  const summaries: AttendanceSummary[] = [];

  // Active offerings for current academic year (ay_2)
  const currentOfferings = offerings.filter(o => o.academic_year_id === 'ay_2' && o.is_active);

  // Group by subjects
  for (const offering of currentOfferings) {
    // Look up DepartmentSubject
    const ds = deptSubjects.find(item => item.id === offering.dept_subject_id);
    if (!ds || ds.semester !== student.semester || ds.department_id !== (student.section_id === 'sec_ece_6a' ? 'dept_ece' : 'dept_cse')) {
      continue;
    }

    const subject = subjects.find(sub => sub.id === ds.subject_id);
    if (!subject) continue;

    // Find teaching assignments for this subject offering in the student's section
    const matchingAssignments = assignments.filter(
      ta => ta.offering_id === offering.id && ta.section_id === student.section_id
    );

    if (matchingAssignments.length === 0) continue;

    const assignmentIds = matchingAssignments.map(ta => ta.id);

    // Find conduct classes
    const relatedSessions = sessions.filter(sess => assignmentIds.includes(sess.assignment_id));
    const classes_conducted = relatedSessions.reduce((acc, s) => acc + s.hours, 0);

    // Find student attendance records
    let classes_attended = 0;
    for (const session of relatedSessions) {
      const attRecord = attendance.find(att => att.session_id === session.id && att.student_id === studentId);
      if (attRecord) {
        if (attRecord.status === 'PRESENT') {
          classes_attended += session.hours;
        } else if (attRecord.status === 'LATE') {
          // Late counts as present (maybe 1.0 or 0.5 - let's count 1.0 but make it visually distinct or full credit)
          classes_attended += session.hours;
        } else if (attRecord.status === 'EXCUSED') {
          // For EXCUSED: does it count as class conducted but attended? Or is it full credit? Let's count as present/attended so it doesn't penalize!
          classes_attended += session.hours;
        }
      }
    }

    const percentage = classes_conducted > 0 ? (classes_attended / classes_conducted) * 100 : 100;
    const roundedPercentage = Math.round(percentage * 100) / 100;

    summaries.push({
      id: `summary_curr_${studentId}_${subject.id}`,
      student_id: studentId,
      subject_id: subject.id,
      academic_year_id: 'ay_2',
      semester: student.semester,
      classes_conducted,
      classes_attended,
      percentage: roundedPercentage,
      status: roundedPercentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE',
      created_at: '2026-06-17'
    });
  }

  return summaries;
}
