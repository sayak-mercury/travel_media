import api from './client'

export const sendFriendRequest = (username) => api.post(`/friends/request/${username}`).then(r => r.data)
export const acceptRequest     = (id)       => api.post(`/friends/accept/${id}`).then(r => r.data)
export const rejectRequest     = (id)       => api.post(`/friends/reject/${id}`).then(r => r.data)
export const unfriend          = (username) => api.delete(`/friends/${username}`)
export const getFriends        = ()         => api.get('/friends').then(r => r.data)
export const getFriendRequests = ()         => api.get('/friends/requests').then(r => r.data)
export const getSentRequests   = ()         => api.get('/friends/sent').then(r => r.data)
export const getFriendStatus   = (username) => api.get(`/friends/status/${username}`).then(r => r.data)
export const getCommunityFeed  = (params)   => api.get('/posts/community', { params }).then(r => r.data)
export const searchUsers       = (q)        => api.get('/friends/search', { params: { q } }).then(r => r.data)
