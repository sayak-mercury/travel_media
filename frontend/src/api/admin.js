import api from './client'

export const getPendingQueue = () => api.get('/admin/pending').then((r) => r.data)
export const getAdminUsers = (params) => api.get('/admin/users', { params }).then((r) => r.data)
export const updateAdminUser = (id, data) => api.patch(`/admin/users/${id}`, data).then((r) => r.data)
export const deleteAdminUser = (id) => api.delete(`/admin/users/${id}`)
export const getAdminStats = () => api.get('/admin/stats').then((r) => r.data)
