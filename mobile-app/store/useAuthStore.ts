import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  username: string;
  points: number;
  referral_code?: string;
  status: 'active' | 'banned' | 'pending';
}

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  updateUser: (partial: Partial<User>) => void;
  logout: () => void;
}

const useAuthStore = create<AuthState>((set) => ({
    token: null,
    user: null,
    setAuth: (token, user) => set({ token, user }),
    updateUser: (partial) => set((state) => ({
        user: state.user ? { ...state.user, ...partial } : state.user
    })),
    logout: () => set({ token: null, user: null }),
}));

export default useAuthStore;
