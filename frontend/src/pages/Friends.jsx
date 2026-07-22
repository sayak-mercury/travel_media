import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { getFriends, getFriendRequests, acceptRequest, rejectRequest, unfriend, sendFriendRequest, searchUsers } from '../api/friends'
import { useAuth } from '../context/AuthContext'
import { UserCheck, UserX, Users, UserPlus, Search, Loader } from 'lucide-react'
import toast from 'react-hot-toast'

function Avatar({ user, size = 10 }) {
  const s = `w-${size} h-${size}`
  return (
    <div className={`${s} rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/20 shrink-0`}>
      {user.avatar_url
        ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
        : <div className="w-full h-full flex items-center justify-center text-orange-400 font-bold text-sm">
            {user.username[0].toUpperCase()}
          </div>}
    </div>
  )
}

export default function Friends() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [tab, setTab] = useState('friends')
  const [search, setSearch] = useState('')
  const [discoverQ, setDiscoverQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const debounceRef = useRef(null)

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedQ(discoverQ), 400)
    return () => clearTimeout(debounceRef.current)
  }, [discoverQ])

  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
    enabled: !!user,
  })

  const { data: requests = [], isLoading: loadingRequests } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: getFriendRequests,
    enabled: !!user,
  })

  const { data: searchResults = [], isFetching: searching } = useQuery({
    queryKey: ['userSearch', debouncedQ],
    queryFn: () => searchUsers(debouncedQ),
    enabled: debouncedQ.trim().length >= 1,
  })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['friends'] })
    qc.invalidateQueries({ queryKey: ['friendRequests'] })
    qc.invalidateQueries({ queryKey: ['unreadCount'] })
  }

  const acceptMut = useMutation({
    mutationFn: acceptRequest,
    onSuccess: () => { toast.success('You are now friends!'); invalidate() },
  })

  const rejectMut = useMutation({
    mutationFn: rejectRequest,
    onSuccess: () => { toast.success('Request declined'); invalidate() },
  })

  const unfriendMut = useMutation({
    mutationFn: unfriend,
    onSuccess: () => { toast.success('Unfriended'); invalidate() },
  })

  const addMut = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      toast.success('Friend request sent!')
      invalidate()
      qc.invalidateQueries({ queryKey: ['userSearch', debouncedQ] })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Could not send request'),
  })

  if (!user) { navigate('/login'); return null }

  const filteredFriends = friends.filter(f =>
    f.username.toLowerCase().includes(search.toLowerCase()) ||
    (f.full_name || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">Friends</h1>
          <Link to="/community" className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Users size={14} /> Community feed
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-[#1a1a1a] rounded-xl p-1 border border-white/5 w-fit">
          {[
            ['friends', `Friends${friends.length ? ` (${friends.length})` : ''}`],
            ['requests', `Requests${requests.length ? ` (${requests.length})` : ''}`],
            ['discover', 'Find People'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${tab === key ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Friends tab */}
        {tab === 'friends' && (
          <div>
            {friends.length > 0 && (
              <div className="relative mb-4">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search friends..."
                  className="w-full pl-8 pr-4 py-2.5 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            )}

            {loadingFriends ? (
              <div className="space-y-3">
                {Array(3).fill(0).map((_, i) => <div key={i} className="h-16 bg-[#1a1a1a] rounded-2xl animate-pulse" />)}
              </div>
            ) : filteredFriends.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <UserPlus size={24} className="text-gray-600" />
                </div>
                <h3 className="text-white font-medium mb-1">{search ? 'No matches' : 'No friends yet'}</h3>
                <p className="text-gray-500 text-sm">
                  {search ? 'Try a different search' : 'Visit someone\'s profile to add them as a friend'}
                </p>
                {!search && (
                  <Link to="/videos" className="inline-flex items-center gap-2 mt-4 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-all">
                    Discover creators
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFriends.map(f => (
                  <div key={f.id} className="flex items-center gap-3 bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
                    <Avatar user={f} />
                    <Link to={`/profile/${f.username}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
                      <p className="text-sm font-medium text-white truncate">{f.full_name || f.username}</p>
                      <p className="text-xs text-gray-500">@{f.username}</p>
                    </Link>
                    <button
                      onClick={() => { if (confirm(`Unfriend @${f.username}?`)) unfriendMut.mutate(f.username) }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/10 border border-white/5 rounded-lg transition-all"
                    >
                      <UserX size={12} /> Unfriend
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Discover tab */}
        {tab === 'discover' && (
          <div>
            <div className="relative mb-4">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              {searching && <Loader size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-orange-400 animate-spin" />}
              <input
                value={discoverQ}
                onChange={e => setDiscoverQ(e.target.value)}
                placeholder="Search by username or name..."
                autoFocus
                className="w-full pl-8 pr-8 py-2.5 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            {!debouncedQ.trim() ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Search size={24} className="text-gray-600" />
                </div>
                <p className="text-gray-500 text-sm">Type a name or username to find people</p>
              </div>
            ) : searchResults.length === 0 && !searching ? (
              <div className="text-center py-16">
                <p className="text-gray-500 text-sm">No users found for "{debouncedQ}"</p>
              </div>
            ) : (
              <div className="space-y-2">
                {searchResults.map(u => (
                  <div key={u.id} className="flex items-center gap-3 bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
                    <Avatar user={u} />
                    <Link to={`/profile/${u.username}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
                      <p className="text-sm font-medium text-white truncate">{u.full_name || u.username}</p>
                      <p className="text-xs text-gray-500">@{u.username}</p>
                    </Link>
                    {u.friend_status === 'friends' && (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 px-3 py-1.5 bg-emerald-500/10 rounded-lg">
                        <UserCheck size={12} /> Friends
                      </span>
                    )}
                    {u.friend_status === 'pending_sent' && (
                      <span className="text-xs text-gray-500 px-3 py-1.5 bg-white/5 rounded-lg">Requested</span>
                    )}
                    {u.friend_status === 'pending_received' && (() => {
                      const req = requests.find(r => r.requester?.id === u.id)
                      return req ? (
                        <button
                          onClick={() => acceptMut.mutate(req.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-orange-500 hover:bg-orange-400 text-white rounded-lg transition-all"
                        >
                          <UserCheck size={12} /> Accept
                        </button>
                      ) : (
                        <span className="text-xs text-orange-400 px-3 py-1.5 bg-orange-500/10 rounded-lg">Wants to add you</span>
                      )
                    })()}
                    {u.friend_status === 'none' && (
                      <button
                        onClick={() => addMut.mutate(u.username)}
                        disabled={addMut.isPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-white/10 border border-white/10 rounded-lg transition-all"
                      >
                        <UserPlus size={12} /> Add
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Requests tab */}
        {tab === 'requests' && (
          <div>
            {loadingRequests ? (
              <div className="space-y-3">
                {Array(3).fill(0).map((_, i) => <div key={i} className="h-16 bg-[#1a1a1a] rounded-2xl animate-pulse" />)}
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 bg-[#1a1a1a] rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <UserCheck size={24} className="text-gray-600" />
                </div>
                <h3 className="text-white font-medium mb-1">No pending requests</h3>
                <p className="text-gray-500 text-sm">When someone sends you a friend request, it'll appear here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {requests.map(req => (
                  <div key={req.id} className="flex items-center gap-3 bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
                    <Avatar user={req.requester} />
                    <Link to={`/profile/${req.requester?.username}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
                      <p className="text-sm font-medium text-white truncate">{req.requester?.full_name || req.requester?.username}</p>
                      <p className="text-xs text-gray-500">@{req.requester?.username} wants to be friends</p>
                    </Link>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => acceptMut.mutate(req.id)}
                        disabled={acceptMut.isPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-orange-500 hover:bg-orange-400 text-white rounded-lg transition-all"
                      >
                        <UserCheck size={12} /> Accept
                      </button>
                      <button
                        onClick={() => rejectMut.mutate(req.id)}
                        disabled={rejectMut.isPending}
                        className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 border border-white/5 rounded-lg transition-all"
                      >
                        <UserX size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
