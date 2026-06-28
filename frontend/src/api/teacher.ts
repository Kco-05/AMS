import api from './axios';
import { 
  TeachingAssignment, 
  ClassSession, 
  Attendance, 
  AttendanceAudit 
} from '../types';

export interface ClassSessionPayload {
  assignmentId: string;
  date: string;
  startTime: string;
  endTime: string;
  hours: number;
  topic: string;
}

export interface MarkAttendancePayload {
  sessionId: string;
  records: {
    studentId: string;
    status: 'PRESENT' | 'ABSENT';
    remarks?: string;
  }[];
}

export interface UpdateAttendancePayload {
  status?: 'PRESENT' | 'ABSENT';
  remarks?: string;
  reason: string; // Required when updating
}

export const teacherApi = {
  // Assignments
  getMyTeachingAssignments: async (): Promise<{ teachingAssignments: any[] }> => {
    const { data } = await api.get('/api/teacher/teaching-assignments');
    return data;
  },

  // Sessions
  createClassSession: async (payload: ClassSessionPayload): Promise<{ classSession: any }> => {
    const { data } = await api.post('/api/teacher/class-sessions', payload);
    return data;
  },
  
  getMyClassSessions: async (): Promise<{ classSessions: any[] }> => {
    const { data } = await api.get('/api/teacher/class-sessions');
    return data;
  },

  deleteClassSession: async (sessionId: string): Promise<void> => {
    // We are simulating this for now since backend doesn't have delete for sessions
    // The user decided "Pending decision" for deleting sessions, so we'll throw an error
    // to inform the UI if called.
    throw new Error('Deleting sessions is not supported by the backend yet.');
  },

  // Attendance
  markAttendance: async (payload: MarkAttendancePayload): Promise<{ count: number; records: any[] }> => {
    const { data } = await api.post('/api/teacher/attendance', payload);
    return data;
  },
  
  updateAttendance: async (attendanceId: string, payload: UpdateAttendancePayload): Promise<{ record: any }> => {
    const { data } = await api.patch(`/api/teacher/attendance/${attendanceId}`, payload);
    return data;
  },
  
  getAttendanceForSession: async (sessionId: string): Promise<{ count: number; records: any[] }> => {
    const { data } = await api.get(`/api/teacher/attendance/session/${sessionId}`);
    return data;
  },
  
  getAttendanceAudits: async (): Promise<{ audits: any[] }> => {
    const { data } = await api.get('/api/teacher/attendance-audits');
    return data;
  }
};
