import api from './client'

export const getPosts = (params) => api.get('/posts', { params }).then((r) => r.data)
export const getFeaturedPosts = () => api.get('/posts/featured').then((r) => r.data)
export const getPost = (id) => api.get(`/posts/${id}`).then((r) => r.data)
export const createPost = (data) => api.post('/posts', data).then((r) => r.data)
export const updatePost = (id, data) => api.patch(`/posts/${id}`, data).then((r) => r.data)
export const deletePost = (id) => api.delete(`/posts/${id}`)
export const likePost = (id) => api.post(`/posts/${id}/like`).then((r) => r.data)
export const checkPostLiked = (id) => api.get(`/posts/${id}/liked`).then((r) => r.data)
export const getPostComments = (id) => api.get(`/posts/${id}/comments`).then((r) => r.data)
export const addPostComment = (id, content) => api.post(`/posts/${id}/comments`, { content }).then((r) => r.data)
export const deletePostComment = (postId, commentId) => api.delete(`/posts/${postId}/comments/${commentId}`)
export const uploadCover = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/posts/upload/cover', fd).then((r) => r.data)
}

export const uploadPostImage = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/posts/upload/image', fd).then((r) => r.data)
}

export const approvePost = (id) => api.patch(`/admin/posts/${id}/approve`).then((r) => r.data)
export const rejectPost = (id) => api.patch(`/admin/posts/${id}/reject`).then((r) => r.data)
