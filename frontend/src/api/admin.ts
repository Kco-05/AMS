import api from './axios';

export const adminApi = {
  // Departments
  getDepartments: async () => {
    const { data } = await api.get('/api/admin/departments');
    return data.departments;
  },
  createDepartment: async (dept: any) => {
    const { data } = await api.post('/api/admin/departments', dept);
    return data;
  },
  deleteDepartment: async (id: string) => {
    const { data } = await api.delete(`/api/admin/departments/${id}`);
    return data;
  },

  // Academic Years
  getAcademicYears: async () => {
    const { data } = await api.get('/api/admin/academic-years');
    return data.academicYears;
  },
  createAcademicYear: async (payload: { yearName: string; startDate: string; endDate: string; isCurrent: boolean }) => {
    const { data } = await api.post('/api/admin/academic-years', payload);
    return data;
  },

  // Sections
  getSections: async () => {
    const { data } = await api.get('/api/admin/sections');
    return data.sections;
  },
  createSection: async (section: any) => {
    const { data } = await api.post('/api/admin/sections', section);
    return data;
  },
  updateSection: async (id: string, payload: any) => {
    const { data } = await api.put(`/api/admin/sections/${id}`, payload);
    return data;
  },

  // Subjects
  getSubjects: async () => {
    const { data } = await api.get('/api/admin/subjects');
    return data.subjects;
  },
  createSubject: async (subject: any) => {
    const { data } = await api.post('/api/admin/subjects', subject);
    return data.subject;
  },
  deleteSubject: async (id: string) => {
    const { data } = await api.delete(`/api/admin/subjects/${id}`);
    return data;
  },
  createDepartmentSubject: async (payload: {
    departmentId: string;
    subjectId: string;
    semester: number;
    isDefault: boolean;
  }) => {
    const { data } = await api.post('/api/admin/department-subjects', payload);
    return data;
  },

  // Students
  getStudents: async () => {
    const { data } = await api.get('/api/admin/students');
    return data.students;
  },
  createStudent: async (student: {
    name: string;
    departmentId: string;
    sectionId: string;
    academicYearId: string;
    admissionYear: number;
    currentSemester: number;
  }) => {
    const { data } = await api.post('/api/admin/students', student);
    return data;
  },
  deleteStudent: async (id: string) => {
    const { data } = await api.delete(`/api/admin/students/${id}`);
    return data;
  },

  // Teachers
  getTeachers: async () => {
    const { data } = await api.get('/api/admin/teachers');
    return data.teachers;
  },
  createTeacher: async (teacher: {
    name: string;
    email: string;
    departmentId: string;
    employeeId: string;
    isHod: boolean;
    isActive: boolean;
  }) => {
    const { data } = await api.post('/api/admin/teachers', teacher);
    return data;
  },
  deleteTeacher: async (id: string) => {
    const { data } = await api.delete(`/api/admin/teachers/${id}`);
    return data;
  },
  updateTeacher: async (id: string, payload: any) => {
    const { data } = await api.put(`/api/admin/teachers/${id}`, payload);
    return data;
  }
};
