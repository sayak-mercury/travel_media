import api from './client'

export const getUserProfile = (username) => api.get(`/users/${username}`).then((r) => r.data)
export const getUserVideos = (username, params) => api.get(`/users/${username}/videos`, { params }).then((r) => r.data)
export const getUserPosts = (username, params) => api.get(`/users/${username}/posts`, { params }).then((r) => r.data)
export const toggleFollow = (username) => api.post(`/users/${username}/follow`).then((r) => r.data)
export const getFollowers = (username) => api.get(`/users/${username}/followers`).then((r) => r.data)
export const getFollowing = (username) => api.get(`/users/${username}/following`).then((r) => r.data)
