import api from './axios';

export const hodApi = {
  getDashboard: async () => {
    const { data } = await api.get('/api/hod/dashboard');
    return data;
  },

  getAttendanceDefaulters: async (threshold?: number) => {
    const params = threshold !== undefined ? { threshold } : {};
    const { data } = await api.get('/api/hod/attendance-defaulters', { params });
    return data;
  },

  getAttendanceAudits: async () => {
    const { data } = await api.get('/api/hod/attendance-audits');
    return data;
  }
};
