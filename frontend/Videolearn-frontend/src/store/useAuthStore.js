import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('youtubetolearn_token') || localStorage.getItem('videoatlas_token') || null,
  user: JSON.parse(localStorage.getItem('youtubetolearn_user') || localStorage.getItem('videoatlas_user') || 'null'),
  isAuthenticated: !!(localStorage.getItem('youtubetolearn_token') || localStorage.getItem('videoatlas_token')),

  setAuth: (token, user) => {
    localStorage.setItem('youtubetolearn_token', token);
    localStorage.setItem('youtubetolearn_user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('youtubetolearn_token');
    localStorage.removeItem('youtubetolearn_user');
    localStorage.removeItem('videoatlas_token');
    localStorage.removeItem('videoatlas_user');
    set({ token: null, user: null, isAuthenticated: false });
  },
}));
