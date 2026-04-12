import axios, { InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'
import { useAuthStore } from '../store/authStore'

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})

api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        // First try Zustand store (rehydrated state)
        let token = useAuthStore.getState().token

        // Fallback: read directly from localStorage in case Zustand hasn't rehydrated yet
        if (!token) {
            try {
                const raw = localStorage.getItem('auth-storage')
                if (raw) {
                    const parsed = JSON.parse(raw)
                    token = parsed?.state?.token ?? null
                }
            } catch (_) { }
        }

        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error: AxiosError) => {
        return Promise.reject(error)
    }
)

api.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
        if (error.response?.status === 401) {
            useAuthStore.getState().logout()
        }
        return Promise.reject(error)
    }
)

export default api
