import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getCommunityFeed } from '../api/friends'
import { getFriends } from '../api/friends'
import PostCard from '../components/PostCard'
import { Users, UserPlus } from 'lucide-react'

export default function Community() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)

  const { data: feed, isLoading: feedLoading } = useQuery({
    queryKey: ['communityFeed', page],
    queryFn: () => getCommunityFeed({ page, per_page: 12 }),
    enabled: !!user,
  })

  const { data: friends = [] } = useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
    enabled: !!user,
  })

  if (!user) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🌍</div>
          <h2 className="text-xl font-bold text-white mb-2">Join the community</h2>
          <p className="text-gray-500 text-sm mb-5">Sign in to see posts from your friends and people you follow</p>
          <Link to="/login" className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all">
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  const posts = feed?.items || []
  const total = feed?.total || 0
  const pages = feed?.pages || 1

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users size={22} className="text-orange-400" /> Community
            </h1>
            <p className="text-sm text-gray-500 mt-1">Posts from your friends and people you follow, first</p>
          </div>
          <Link
            to="/friends"
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-xl text-sm transition-all"
          >
            <UserPlus size={14} /> Manage friends
          </Link>
        </div>

        {/* Friends strip */}
        {friends.length > 0 && (
          <div className="mb-8">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Your friends</p>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {friends.map((f) => (
                <Link key={f.id} to={`/profile/${f.username}`} className="flex flex-col items-center gap-1.5 shrink-0 group">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-orange-500/20 border-2 border-orange-500/20 group-hover:border-orange-500/50 transition-all">
                    {f.avatar_url
                      ? <img src={f.avatar_url} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-orange-400 font-bold text-sm">{f.username[0].toUpperCase()}</div>}
                  </div>
                  <span className="text-xs text-gray-400 group-hover:text-white transition-colors max-w-[56px] truncate">{f.username}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Feed */}
        {feedLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="aspect-[4/3] bg-[#1a1a1a] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-[#1a1a1a] flex items-center justify-center mx-auto mb-4">
              <Users size={28} className="text-gray-600" />
            </div>
            <h3 className="text-white font-semibold mb-1">Nothing here yet</h3>
            <p className="text-gray-500 text-sm mb-5">
              {friends.length === 0
                ? 'Add friends and follow creators to build your community feed.'
                : 'Your friends haven\'t posted anything yet.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <Link to="/friends" className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all">
                <UserPlus size={14} /> Find friends
              </Link>
              <Link to="/posts" className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 px-5 py-2.5 rounded-xl text-sm transition-all">
                Browse all posts
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-gray-500 mb-4">{total} post{total !== 1 ? 's' : ''} · friends & following first</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {posts.map((p) => <PostCard key={p.id} post={p} />)}
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-4 py-2 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-gray-300 hover:text-white disabled:opacity-30 transition-all">
                  Previous
                </button>
                <span className="text-sm text-gray-500">Page {page} of {pages}</span>
                <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}
                  className="px-4 py-2 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-gray-300 hover:text-white disabled:opacity-30 transition-all">
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
