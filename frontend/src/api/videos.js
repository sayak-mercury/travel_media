import api from './client'

export const getVideos = (params) => api.get('/videos', { params }).then((r) => r.data)
export const getFeatured = () => api.get('/videos/featured').then((r) => r.data)
export const getVideo = (id) => api.get(`/videos/${id}`).then((r) => r.data)
export const getStats = () => api.get('/videos/stats').then((r) => r.data)
export const createVideo = (data) => api.post('/videos', data).then((r) => r.data)
export const updateVideo = (id, data) => api.patch(`/videos/${id}`, data).then((r) => r.data)
export const deleteVideo = (id) => api.delete(`/videos/${id}`)
export const likeVideo = (id) => api.post(`/videos/${id}/like`).then((r) => r.data)
export const checkLiked = (id) => api.get(`/videos/${id}/liked`).then((r) => r.data)
export const toggleBookmark = (id) => api.post(`/videos/${id}/bookmark`).then((r) => r.data)
export const checkBookmarked = (id) => api.get(`/videos/${id}/bookmarked`).then((r) => r.data)
export const getComments = (id) => api.get(`/videos/${id}/comments`).then((r) => r.data)
export const addComment = (id, content) => api.post(`/videos/${id}/comments`, { content }).then((r) => r.data)
export const deleteComment = (videoId, commentId) => api.delete(`/videos/${videoId}/comments/${commentId}`)
export const uploadThumbnail = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/videos/upload/thumbnail', fd).then((r) => r.data)
}

export const approveVideo = (id) => api.patch(`/admin/videos/${id}/approve`).then((r) => r.data)
export const rejectVideo = (id) => api.patch(`/admin/videos/${id}/reject`).then((r) => r.data)
