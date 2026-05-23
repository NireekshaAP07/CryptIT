import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
    baseURL: '/api',
    timeout: 60000, // 60s for AI analysis
    headers: { 'Content-Type': 'application/json' }
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('zynex_token')
        if (token) config.headers.Authorization = `Bearer ${token}`
        return config
    },
    (error) => Promise.reject(error)
)

// ─── Response Interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error.response?.data?.message || error.message || 'Network error'
        if (error.response?.status === 401) {
            localStorage.removeItem('zynex_token')
            delete api.defaults.headers.common['Authorization']
            if (!window.location.pathname.includes('/login')) {
                window.location.href = '/login'
            }
        }
        return Promise.reject({ ...error, message })
    }
)

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    me: () => api.get('/auth/me')
}

// ─── Certificates API ─────────────────────────────────────────────────────────
export const certAPI = {
    issue: (formData) => api.post('/certificates/issue', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    list: (params) => api.get('/certificates', { params }),
    get: (id) => api.get(`/certificates/${id}`),
    revoke: (id) => api.patch(`/certificates/${id}/revoke`),
    dashboard: () => api.get('/certificates/dashboard')
}

// ─── Verification API ─────────────────────────────────────────────────────────
export const verifyAPI = {
    verify: (formData) => api.post('/verification/verify', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    verifyQR: (certId, token) => api.get(`/verification/qr/${certId}`, { params: { token } }),
    logs: (params) => api.get('/verification/logs', { params })
}

// ─── AI API ───────────────────────────────────────────────────────────────────
export const aiAPI = {
    analyze: (formData) => api.post('/ai/analyze', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 }),
    quickScan: (formData) => api.post('/ai/quick-scan', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })
}

// ─── Ledger API ───────────────────────────────────────────────────────────────
export const ledgerAPI = {
    getChain: (params) => api.get('/ledger', { params }),
    validate: () => api.get('/ledger/validate'),
    getCertBlock: (id) => api.get(`/ledger/certificate/${id}`)
}

// ─── LSB Steganography API ────────────────────────────────────────────────────
export const lsbAPI = {
    embed: (formData) => api.post('/lsb/embed', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }),
    extract: (formData) => api.post('/lsb/extract', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }),
    capacity: (formData) => api.post('/lsb/capacity', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 }),
    health: () => api.get('/lsb/health')
}

export default api
