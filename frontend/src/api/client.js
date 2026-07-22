import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Registered by AuthProvider so the interceptor can trigger a full sign-out
let _onUnauthorized = null
export function setUnauthorizedHandler(fn) { _onUnauthorized = fn }

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // Only sign the user out if they had a token (i.e. they were supposedly logged in)
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      if (_onUnauthorized) _onUnauthorized()
    }
    return Promise.reject(err)
  }
)

export default api
