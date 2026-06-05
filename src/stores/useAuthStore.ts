import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, UserRole } from '../types';
import { mockUsers } from '../utils/mockData';

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (email: string, role: UserRole) => boolean;
  logout: () => void;
  getAllUsers: () => User[];
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      currentUser: null,
      isAuthenticated: false,
      login: (email: string, role: UserRole) => {
        const user = mockUsers.find(u => u.email === email && u.role === role);
        if (user) {
          set({ currentUser: user, isAuthenticated: true });
          return true;
        }
        const fallbackUser = mockUsers.find(u => u.role === role);
        if (fallbackUser) {
          set({ currentUser: fallbackUser, isAuthenticated: true });
          return true;
        }
        return false;
      },
      logout: () => {
        set({ currentUser: null, isAuthenticated: false });
      },
      getAllUsers: () => mockUsers,
    }),
    {
      name: 'auth-storage',
    }
  )
);
