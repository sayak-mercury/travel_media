import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { getVideos } from '../api/videos'
import VideoCard from '../components/VideoCard'
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react'

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'riding', label: '🏍️ Riding' },
  { value: 'travel', label: '✈️ Travel' },
  { value: 'adventure', label: '🏔️ Adventure' },
  { value: 'gear', label: '🎒 Gear' },
  { value: 'tips', label: '💡 Tips' },
]

export default function Videos() {
  const [params, setParams] = useSearchParams()
  const [localSearch, setLocalSearch] = useState(params.get('search') || '')

  const category = params.get('category') || ''
  const search = params.get('search') || ''
  const page = parseInt(params.get('page') || '1', 10)

  useEffect(() => {
    setLocalSearch(params.get('search') || '')
  }, [params])

  const { data, isLoading } = useQuery({
    queryKey: ['videos', { page, category, search }],
    queryFn: () => getVideos({ page, per_page: 12, category: category || undefined, search: search || undefined }),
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
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2">All Videos</h1>
          <p className="text-gray-400">
            {data ? `${data.total} vlog${data.total !== 1 ? 's' : ''} — exploring the world one road at a time` : 'Loading...'}
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search by title, location, tags..."
                className="w-full pl-9 pr-3 py-2.5 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-medium transition-colors">
              Search
            </button>
            {search && (
              <button type="button" onClick={() => { setLocalSearch(''); set('search', '') }} className="px-3 py-2.5 bg-white/5 hover:bg-white/10 text-gray-400 rounded-xl text-sm transition-colors">
                ✕
              </button>
            )}
          </form>

          {/* Category chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal size={14} className="text-gray-500 shrink-0" />
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                onClick={() => set('category', c.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${category === c.value ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5'}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active filters */}
        {(search || category) && (
          <div className="flex items-center gap-2 mb-6 flex-wrap">
            <span className="text-xs text-gray-500">Active filters:</span>
            {category && <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">{category}</span>}
            {search && <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">"{search}"</span>}
          </div>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="bg-[#1a1a1a] rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-video bg-white/5" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-white/5 rounded w-3/4" />
                  <div className="h-3 bg-white/5 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🗺️</div>
            <h3 className="text-xl font-semibold text-white mb-2">No vlogs found</h3>
            <p className="text-gray-500 text-sm">Try adjusting your filters or search terms</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {data.items.map((v) => <VideoCard key={v.id} video={v} />)}
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-10">
            <button
              onClick={() => set('page', page - 1)}
              disabled={page === 1}
              className="flex items-center gap-1 px-4 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl text-sm transition-colors"
            >
              <ChevronLeft size={16} /> Prev
            </button>
            <div className="flex items-center gap-1">
              {[...Array(Math.min(data.pages, 7))].map((_, i) => {
                const p = i + 1
                return (
                  <button
                    key={p}
                    onClick={() => set('page', p)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${page === p ? 'bg-orange-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => set('page', page + 1)}
              disabled={page === data.pages}
              className="flex items-center gap-1 px-4 py-2 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl text-sm transition-colors"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
