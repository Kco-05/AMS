import api from './axios';

export const adminApi = {
  // Departments
  getDepartments: async () => {
    const { data } = await api.get('/api/admin/departments');
    return data;
  },
  createDepartment: async (dept: any) => {
    const { data } = await api.post('/api/admin/departments', dept);
    return data;
  },
  deleteDepartment: async (id: string) => {
    const { data } = await api.delete(`/api/admin/departments/${id}`);
    return data;
  },

  // Sections
  getSections: async () => {
    const { data } = await api.get('/api/admin/sections');
    return data;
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
    return data;
  },
  createSubject: async (subject: any) => {
    const { data } = await api.post('/api/admin/subjects', subject);
    return data;
  },
  deleteSubject: async (id: string) => {
    const { data } = await api.delete(`/api/admin/subjects/${id}`);
    return data;
  },
  createDepartmentSubject: async (payload: any) => {
    const { data } = await api.post('/api/admin/department-subjects', payload);
    return data;
  },

  // Students
  getStudents: async () => {
    const { data } = await api.get('/api/admin/students');
    return data;
  },
  createStudent: async (student: any) => {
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
    return data;
  },
  createTeacher: async (teacher: any) => {
    const { data } = await api.post('/api/admin/teachers', teacher);
    return data;
  },
  deleteTeacher: async (id: string) => {
    const { data } = await api.delete(`/api/admin/teachers/${id}`);
    return data;
  }
};
