import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { getPosts } from '../api/posts'
import PostCard from '../components/PostCard'
import { useAuth } from '../context/AuthContext'
import { Search, PenLine, ChevronLeft, ChevronRight } from 'lucide-react'

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'riding', label: '🏍️ Riding' },
  { value: 'travel', label: '✈️ Travel' },
  { value: 'adventure', label: '🏔️ Adventure' },
  { value: 'gear', label: '🎒 Gear' },
  { value: 'tips', label: '💡 Tips' },
]

export default function Posts() {
  const [params, setParams] = useSearchParams()
  const [localSearch, setLocalSearch] = useState(params.get('search') || '')
  const { user } = useAuth()

  const category = params.get('category') || ''
  const search = params.get('search') || ''
  const page = parseInt(params.get('page') || '1', 10)

  useEffect(() => { setLocalSearch(params.get('search') || '') }, [params])

  const { data, isLoading } = useQuery({
    queryKey: ['posts', { page, category, search }],
    queryFn: () => getPosts({ page, per_page: 12, category: category || undefined, search: search || undefined }),
    placeholderData: keepPreviousData,
  })

  function set(key, val) {
    const next = new URLSearchParams(params)
    if (val) next.set(key, val); else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  function handleSearch(e) {
    e.preventDefault()
    set('search', localSearch.trim())
  }

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2">Written Vlogs</h1>
            <p className="text-gray-400">
              {data ? `${data.total} post${data.total !== 1 ? 's' : ''} — stories from the road` : 'Loading...'}
            </p>
          </div>
          {user && (
            <Link
              to="/posts/new"
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/20 hover:-translate-y-0.5 shrink-0"
            >
              <PenLine size={15} /> Write a Post
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search posts..."
                className="w-full pl-9 pr-4 py-2.5 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-medium transition-colors">
              Search
            </button>
          </form>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 flex-wrap mb-8">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => set('category', c.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                category === c.value
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                  : 'bg-[#1a1a1a] text-gray-400 border border-white/5 hover:border-orange-500/30 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="animate-pulse bg-[#1a1a1a] rounded-2xl overflow-hidden">
                <div className="aspect-video bg-white/5" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-white/5 rounded w-3/4" />
                  <div className="h-3 bg-white/5 rounded w-full" />
                  <div className="h-3 bg-white/5 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : data?.items?.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">✍️</div>
            <h3 className="text-xl font-bold text-white mb-2">No posts yet</h3>
            <p className="text-gray-500 mb-6">
              {search ? `No results for "${search}"` : 'Be the first to write a post!'}
            </p>
            {user && (
              <Link to="/posts/new" className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-6 py-2.5 rounded-xl font-semibold transition-all">
                <PenLine size={15} /> Write the first post
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-10">
            <button
              onClick={() => set('page', page - 1)}
              disabled={page === 1}
              className="p-2 rounded-lg bg-[#1a1a1a] border border-white/5 text-gray-400 hover:border-orange-500/30 hover:text-white disabled:opacity-30 transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm text-gray-400">Page {page} of {data.pages}</span>
            <button
              onClick={() => set('page', page + 1)}
              disabled={page === data.pages}
              className="p-2 rounded-lg bg-[#1a1a1a] border border-white/5 text-gray-400 hover:border-orange-500/30 hover:text-white disabled:opacity-30 transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
