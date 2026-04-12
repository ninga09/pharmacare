import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
    id: number
    username: string
    email?: string
    role: string
    first_name: string
    last_name: string
    role_data?: {
        id: number;
        name: string;
        is_admin: boolean;
        [key: string]: any;
    }
}

interface AuthState {
    user: User | null
    token: string | null
    refreshToken: string | null
    isAuthenticated: boolean
    login: (user: User, token: string, refreshToken?: string) => void
    logout: () => void
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            refreshToken: null,
            isAuthenticated: false,
            login: (user, token, refreshToken = undefined) =>
                set({ user, token, refreshToken, isAuthenticated: true }),
            logout: () => set({ user: null, token: null, refreshToken: null, isAuthenticated: false }),
        }),
        {
            name: 'auth-storage',
        }
    )
)
