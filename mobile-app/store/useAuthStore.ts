import { create } from 'zustand';
import axios from 'axios';
import { API_URL } from '../config';
import { supabase } from '../lib/supabase';
import { getDeviceId } from '../lib/deviceId';

interface User {
    id: string;
    email: string;
    username: string;
    points: number;
    referral_code?: string;
    status: 'active' | 'banned' | 'pending';
}

function normalizeUser(data: any): User {
    if (!data) throw new Error('Empty user profile');
    const u = data.user || data;
    return {
        id: u.id,
        email: u.email,
        username: u.username,
        points: u.points ?? 0,
        referral_code: u.referral_code,
        status: u.status || 'active',
    };
}

interface AuthState {
    token: string | null;
    user: User | null;
    hydrated: boolean;
    isAdminMode: boolean;
    justLoggedIn: boolean;
    setAuth: (token: string, user: User) => void;
    setAdminMode: (mode: boolean) => void;
    setJustLoggedIn: (val: boolean) => void;
    updateUser: (partial: Partial<User>) => void;
    logout: () => Promise<void>;
    hydrate: () => Promise<void>;
}

const useAuthStore = create<AuthState>((set, get) => ({
    token: null,
    user: null,
    hydrated: false,
    isAdminMode: false,
    justLoggedIn: false,
    setAuth: (token, user) => {
        set({ token, user, isAdminMode: false, justLoggedIn: true });
    },
    setAdminMode: (mode) => set({ isAdminMode: mode }),
    setJustLoggedIn: (val) => set({ justLoggedIn: val }),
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
        if (get().hydrated) return;
        try {
            const sessionPromise = supabase.auth.getSession();
            const timeout = new Promise<{ data: { session: null } }>((resolve) =>
                setTimeout(() => resolve({ data: { session: null } }), 8000)
            );
            const { data: { session } } = await Promise.race([sessionPromise, timeout]);
            if (session?.access_token) {
                try {
                    const res = await axios.get(`${API_URL}/api/users/me`, {
                        headers: { Authorization: `Bearer ${session.access_token}` },
                    });
                    set({ token: session.access_token, user: normalizeUser(res.data) });
                    // Register device for anti-cheat tracking (fire-and-forget)
                    getDeviceId().then(deviceId => {
                        axios.post(`${API_URL}/api/auth/device`, { device_id: deviceId }, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                        }).catch(() => { /* silent — non-critical */ });
                    });
                } catch (profileErr: any) {
                    // Profile might not exist yet (trigger failed, email confirmation flow)
                    // Try to create it via backend fallback
                    try {
                        await axios.post(`${API_URL}/api/auth/`, {
                            username: session.user.user_metadata?.username,
                            referral_code_input: session.user.user_metadata?.referral_code_input,
                        }, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                        });
                        const retryRes = await axios.get(`${API_URL}/api/users/me`, {
                            headers: { Authorization: `Bearer ${session.access_token}` },
                        });
                        set({ token: session.access_token, user: normalizeUser(retryRes.data) });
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

// Only clear store on explicit sign-out (not on INITIAL_SESSION null before hydrate)
supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
        useAuthStore.setState({ token: null, user: null });
        return;
    }
    if (session?.access_token && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')) {
        const current = useAuthStore.getState();
        if (!current.token || current.token !== session.access_token) {
            useAuthStore.setState({ token: session.access_token });
        }
    }
});

// Setup axios interceptor for auto-logout on 401/403
let interceptorSetup = false;
export const setupAxiosInterceptors = () => {
    if (interceptorSetup) return;
    interceptorSetup = true;
    
    // Global 10-second timeout to prevent infinite hanging
    axios.defaults.timeout = 10000;
    
    axios.interceptors.response.use(
        response => response,
        error => {
            const status = error.response?.status;
            const hadAuth = Boolean(error.config?.headers?.Authorization);
            const isBanned = status === 403 && error.response?.data?.error?.toLowerCase?.().includes?.('banned');
            if (hadAuth && useAuthStore.getState().token) {
                if (status === 403 && isBanned) {
                    const u = useAuthStore.getState().user;
                    if (u) useAuthStore.setState({ user: { ...u, status: 'banned' } });
                } else if (status === 401) {
                    useAuthStore.getState().logout();
                }
            }
            return Promise.reject(error);
        }
    );
};

export default useAuthStore;
