import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserProfile, getUserVideos, getUserPosts, toggleFollow, getFollowers, getFollowing } from '../api/users'
import { getFriends, unfriend } from '../api/friends'
import { useAuth } from '../context/AuthContext'
import VideoCard from '../components/VideoCard'
import PostCard from '../components/PostCard'
import FriendButton from '../components/FriendButton'
import { UserPlus, UserMinus, UserX, X, Calendar, Users } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

// ── Shared avatar used in modal and friends tab ────────────────────────────────
function Avatar({ user }) {
  return (
    <div className="w-10 h-10 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/20 shrink-0">
      {user.avatar_url
        ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
        : <div className="w-full h-full flex items-center justify-center text-orange-400 font-bold text-sm">
            {user.username[0].toUpperCase()}
          </div>}
    </div>
  )
}

// ── Modal for followers / following lists ─────────────────────────────────────
function SocialModal({ title, users, isLoading, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative bg-[#1a1a1a] rounded-2xl border border-white/10 w-full max-w-sm shadow-2xl flex flex-col"
        style={{ maxHeight: '70vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <h3 className="font-semibold text-white">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto p-2 flex-1">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {Array(4).fill(0).map((_, i) => (
                <div key={i} className="h-14 bg-white/5 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">Nobody here yet</div>
          ) : (
            <div className="space-y-0.5">
              {users.map(u => (
                <Link
                  key={u.id}
                  to={`/profile/${u.username}`}
                  onClick={onClose}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors"
                >
                  <Avatar user={u} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.full_name || u.username}</p>
                    <p className="text-xs text-gray-500">@{u.username}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Profile() {
  const { username } = useParams()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState('videos')
  const [socialModal, setSocialModal] = useState(null) // 'followers' | 'following' | null

  const isOwnProfile = user?.username === username

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', username],
    queryFn: () => getUserProfile(username),
  })
  const { data: videos } = useQuery({
    queryKey: ['userVideos', username],
    queryFn: () => getUserVideos(username, { per_page: 12 }),
    enabled: tab === 'videos',
  })
  const { data: posts } = useQuery({
    queryKey: ['userPosts', username],
    queryFn: () => getUserPosts(username, { per_page: 12 }),
    enabled: tab === 'posts',
  })
  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
    enabled: isOwnProfile && tab === 'friends',
  })
  const { data: followers = [], isFetching: loadingFollowers } = useQuery({
    queryKey: ['followers', username],
    queryFn: () => getFollowers(username),
    enabled: socialModal === 'followers',
  })
  const { data: following = [], isFetching: loadingFollowing } = useQuery({
    queryKey: ['following', username],
    queryFn: () => getFollowing(username),
    enabled: socialModal === 'following',
  })

  const followMut = useMutation({
    mutationFn: () => toggleFollow(username),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['profile', username] })
      toast.success(data.is_following ? `Following @${username}` : `Unfollowed @${username}`)
    },
    onError: () => toast.error('Sign in to follow'),
  })

  const unfriendMut = useMutation({
    mutationFn: (u) => unfriend(u),
    onSuccess: () => {
      toast.success('Unfriended')
      qc.invalidateQueries({ queryKey: ['friends'] })
    },
  })

  if (isLoading) {
    return (
      <div className="min-h-screen pt-20 animate-pulse">
        <div className="max-w-4xl mx-auto px-4 py-10">
          <div className="flex gap-6 mb-8">
            <div className="w-24 h-24 rounded-full bg-[#1a1a1a]" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="h-6 bg-white/5 rounded w-40" />
              <div className="h-4 bg-white/5 rounded w-64" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">👤</div>
          <h2 className="text-xl font-bold text-white mb-2">User not found</h2>
        </div>
      </div>
    )
  }

  const tabs = [
    ['videos', 'Videos'],
    ['posts', 'Posts'],
    ...(isOwnProfile ? [['friends', 'Friends']] : []),
  ]

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">

        {/* Profile header */}
        <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-full overflow-hidden bg-orange-500/20 border-2 border-orange-500/30 shrink-0">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-orange-400 text-3xl font-bold">
                    {profile.username[0].toUpperCase()}
                  </div>}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h1 className="text-xl font-bold text-white">{profile.full_name || profile.username}</h1>
                <span className="text-sm text-gray-500">@{profile.username}</span>
              </div>
              {profile.bio && <p className="text-gray-400 text-sm mb-3">{profile.bio}</p>}
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Calendar size={12} />
                Joined {format(new Date(profile.created_at), 'MMMM yyyy')}
              </div>
            </div>

            {/* Action */}
            {!isOwnProfile && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => user ? followMut.mutate() : toast.error('Sign in to follow')}
                  disabled={followMut.isPending}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    profile.is_following
                      ? 'bg-white/10 text-gray-300 hover:bg-red-500/10 hover:text-red-400 border border-white/10'
                      : 'bg-orange-500 hover:bg-orange-400 text-white shadow-lg shadow-orange-500/20'
                  }`}
                >
                  {profile.is_following ? <><UserMinus size={15} /> Following</> : <><UserPlus size={15} /> Follow</>}
                </button>
                <FriendButton username={profile.username} />
              </div>
            )}
            {isOwnProfile && (
              <Link
                to="/settings"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-white/10 text-gray-300 hover:bg-white/15 border border-white/10 transition-all shrink-0"
              >
                Edit profile
              </Link>
            )}
          </div>

          {/* Stats — all items are clickable */}
          <div className="flex gap-6 mt-5 pt-5 border-t border-white/5">
            <button onClick={() => setTab('videos')} className="text-center group cursor-pointer">
              <p className="font-bold text-white group-hover:text-orange-400 transition-colors">{profile.video_count}</p>
              <p className="text-xs text-gray-500 group-hover:text-orange-400 transition-colors underline-offset-2 group-hover:underline">Videos</p>
            </button>
            <button onClick={() => setTab('posts')} className="text-center group cursor-pointer">
              <p className="font-bold text-white group-hover:text-orange-400 transition-colors">{profile.post_count ?? 0}</p>
              <p className="text-xs text-gray-500 group-hover:text-orange-400 transition-colors underline-offset-2 group-hover:underline">Posts</p>
            </button>
            <button onClick={() => setSocialModal('followers')} className="text-center group cursor-pointer">
              <p className="font-bold text-white group-hover:text-orange-400 transition-colors">{profile.follower_count}</p>
              <p className="text-xs text-gray-500 group-hover:text-orange-400 transition-colors underline-offset-2 group-hover:underline">Followers</p>
            </button>
            <button onClick={() => setSocialModal('following')} className="text-center group cursor-pointer">
              <p className="font-bold text-white group-hover:text-orange-400 transition-colors">{profile.following_count}</p>
              <p className="text-xs text-gray-500 group-hover:text-orange-400 transition-colors underline-offset-2 group-hover:underline">Following</p>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-[#1a1a1a] rounded-xl p-1 border border-white/5 w-fit">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === key ? 'bg-orange-500 text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Videos tab */}
        {tab === 'videos' && (
          <div>
            {!videos ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="aspect-video bg-[#1a1a1a] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : videos.items.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-4xl mb-3">🎬</div>
                <p className="text-gray-500">No videos yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {videos.items.map((v) => <VideoCard key={v.id} video={v} />)}
              </div>
            )}
          </div>
        )}

        {/* Posts tab */}
        {tab === 'posts' && (
          <div>
            {!posts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="aspect-video bg-[#1a1a1a] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : posts.items.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-4xl mb-3">✍️</div>
                <p className="text-gray-500">No posts yet</p>
                {isOwnProfile && (
                  <Link
                    to="/posts/new"
                    className="inline-flex items-center gap-2 mt-4 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-all"
                  >
                    Write your first post
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {posts.items.map((p) => <PostCard key={p.id} post={p} />)}
              </div>
            )}
          </div>
        )}

        {/* Friends tab — own profile only */}
        {tab === 'friends' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">
                {friends.length > 0 ? `${friends.length} friend${friends.length !== 1 ? 's' : ''}` : ''}
              </p>
              <Link
                to="/friends"
                className="flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 transition-colors"
              >
                <Users size={13} /> Manage friends
              </Link>
            </div>

            {loadingFriends ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array(4).fill(0).map((_, i) => (
                  <div key={i} className="h-18 bg-[#1a1a1a] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : friends.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-4xl mb-3">🤝</div>
                <p className="text-gray-500 text-sm mb-4">No friends yet</p>
                <Link
                  to="/friends"
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2 rounded-xl text-sm font-semibold transition-all"
                >
                  Find friends
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {friends.map(f => (
                  <div key={f.id} className="flex items-center gap-3 bg-[#1a1a1a] border border-white/5 rounded-2xl p-4">
                    <Avatar user={f} />
                    <Link
                      to={`/profile/${f.username}`}
                      className="flex-1 min-w-0 hover:opacity-80 transition-opacity"
                    >
                      <p className="text-sm font-medium text-white truncate">{f.full_name || f.username}</p>
                      <p className="text-xs text-gray-500">@{f.username}</p>
                    </Link>
                    <button
                      onClick={() => {
                        if (confirm(`Unfriend @${f.username}?`)) unfriendMut.mutate(f.username)
                      }}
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
      </div>

      {/* Followers / Following modal */}
      {socialModal && (
        <SocialModal
          title={socialModal === 'followers'
            ? `Followers · @${username}`
            : `Following · @${username}`}
          users={socialModal === 'followers' ? followers : following}
          isLoading={socialModal === 'followers' ? loadingFollowers : loadingFollowing}
          onClose={() => setSocialModal(null)}
        />
      )}
    </div>
  )
}
