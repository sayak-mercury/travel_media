import api from './client'

export const register = (data) => api.post('/auth/register', data).then((r) => r.data)
export const login = (data) => api.post('/auth/login', data).then((r) => r.data)
export const getMe = () => api.get('/auth/me').then((r) => r.data)
export const updateMe = (data) => api.patch('/auth/me', data).then((r) => r.data)
export const changePassword = (data) => api.post('/auth/me/password', data).then((r) => r.data)
export const uploadAvatar = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/auth/me/avatar', fd).then((r) => r.data)
}
export const getMyVideos = (params) => api.get('/auth/me/videos', { params }).then((r) => r.data)
export const getMyPosts = (params) => api.get('/auth/me/posts', { params }).then((r) => r.data)
export const getMyBookmarks = (params) => api.get('/auth/me/bookmarks', { params }).then((r) => r.data)
