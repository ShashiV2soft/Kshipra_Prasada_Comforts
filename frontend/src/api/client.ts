import axios from 'axios'
import { useAuthStore } from '../store/auth'

const BASE_URL = import.meta.env.VITE_API_URL || ''

export const apiClient = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let queue: Array<(token: string) => void> = []

apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const { refreshToken, setAuth, clearAuth, user } = useAuthStore.getState()
      if (!refreshToken) { clearAuth(); return Promise.reject(err) }

      if (isRefreshing) {
        return new Promise((resolve) => {
          queue.push((token) => { original.headers.Authorization = `Bearer ${token}`; resolve(apiClient(original)) })
        })
      }
      isRefreshing = true
      try {
        const res = await axios.post(`${BASE_URL}/api/v1/auth/refresh`, JSON.stringify(refreshToken), { headers: { 'Content-Type': 'application/json' } })
        const { accessToken, refreshToken: newRefresh } = res.data.data
        setAuth(user!, accessToken, newRefresh)
        queue.forEach((cb) => cb(accessToken))
        queue = []
        original.headers.Authorization = `Bearer ${accessToken}`
        return apiClient(original)
      } catch {
        clearAuth()
        return Promise.reject(err)
      } finally { isRefreshing = false }
    }
    return Promise.reject(err)
  }
)
