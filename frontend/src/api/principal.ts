import api from './axios';

export const principalApi = {
  getDashboard: async () => {
    const { data } = await api.get('/api/principal/dashboard');
    return data;
  },

  getAttendanceAudits: async () => {
    const { data } = await api.get('/api/principal/attendance-audits');
    return data;
  }
};
