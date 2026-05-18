import { create } from 'zustand';
import axios from 'axios';
import { API_URL } from '../config';
import { supabase } from '../lib/supabase';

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
    hydrated: boolean;
    setAuth: (token: string, user: User) => void;
    updateUser: (partial: Partial<User>) => void;
    logout: () => Promise<void>;
    hydrate: () => Promise<void>;
}

const useAuthStore = create<AuthState>((set, get) => ({
    token: null,
    user: null,
    hydrated: false,
    setAuth: (token, user) => {
        set({ token, user });
    },
    updateUser: (partial) => {
        const state = get();
        const updated = state.user ? { ...state.user, ...partial } : state.user;
        set({ user: updated });
    },
    logout: async () => {
        await supabase.auth.signOut();
        set({ token: null, user: null });
    },
    hydrate: async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.access_token) {
                try {
                    const res = await axios.get(`${API_URL}/api/users/me`, {
                        headers: { Authorization: `Bearer ${session.access_token}` },
                    });
                    set({ token: session.access_token, user: res.data });
                } catch (profileErr: any) {
                    // Profile might not exist yet (trigger failed, email confirmation flow)
                    // Try to create it via backend fallback
                    try {
                        await axios.post(`${API_URL}/api/auth/create-profile`, {}, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                        });
                        const retryRes = await axios.get(`${API_URL}/api/users/me`, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                        });
                        set({ token: session.access_token, user: retryRes.data });
                    } catch (fallbackErr) {
                        // Backend unreachable or profile creation failed
                        // Use minimal profile so the app isn't stuck
                        set({
                            token: session.access_token,
                            user: {
                                id: session.user.id,
                                email: session.user.email || '',
                                username: (session.user.user_metadata?.username || (session.user.email || '').split('@')[0]),
                                points: 0,
                                referral_code: session.user.id.replace(/-/g, '').toUpperCase(),
                                status: 'active' as const,
                            },
                        });
                    }
                }
            }
        } catch (e) {
            console.error('Auth hydrate error:', e);
        } finally {
            set({ hydrated: true });
        }
    },
}));

// Listen for Supabase auth state changes
supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
        useAuthStore.setState({ token: null, user: null });
    }
});

// Setup axios interceptor for auto-logout on 401/403
let interceptorSetup = false;
export const setupAxiosInterceptors = () => {
    if (interceptorSetup) return;
    interceptorSetup = true;
    axios.interceptors.response.use(
        response => response,
        error => {
            if (error.response?.status === 401 || error.response?.status === 403) {
                useAuthStore.getState().logout();
            }
            return Promise.reject(error);
        }
    );
};

export default useAuthStore;
