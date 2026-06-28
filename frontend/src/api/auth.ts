import api from './axios';
import { User } from '../types';

export interface LoginResponse {
  token: string;
  user: User;
}

export interface MeResponse {
  user: User;
}

export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post('/api/auth/login', { email, password });
    return data;
  },

  me: async (): Promise<MeResponse> => {
    const { data } = await api.get('/api/auth/me');
    return data;
  },
};
