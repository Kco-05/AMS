import api from './axios';
import { Attendance, AttendanceSummary } from '../types';

export const studentApi = {
  getAttendance: async (): Promise<{ count: number; records: Attendance[] }> => {
    const { data } = await api.get('/api/student/attendance');
    return data;
  },

  getAttendanceSummary: async (): Promise<{ summary: AttendanceSummary[] }> => {
    const { data } = await api.get('/api/student/attendance-summary');
    return data;
  },
};
