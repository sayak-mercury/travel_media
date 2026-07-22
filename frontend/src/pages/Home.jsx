import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getFeatured, getVideos, getStats } from '../api/videos'
import VideoCard from '../components/VideoCard'
import { useAuth } from '../context/AuthContext'
import { ArrowRight, Play, MapPin, TrendingUp, Users, Eye, Heart } from 'lucide-react'

const CATEGORIES = [
  { key: 'riding', label: 'Motorcycle', emoji: '🏍️', desc: 'Epic road trips on two wheels' },
  { key: 'travel', label: 'Travel', emoji: '✈️', desc: 'Backpacking & budget adventures' },
  { key: 'adventure', label: 'Adventure', emoji: '🏔️', desc: 'Off the beaten track' },
  { key: 'gear', label: 'Gear', emoji: '🎒', desc: 'Honest gear reviews' },
  { key: 'tips', label: 'Tips', emoji: '💡', desc: 'Plan your next trip' },
]

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 bg-white/5 rounded-xl px-5 py-4 border border-white/5">
      <Icon size={20} className="text-orange-400 shrink-0" />
      <div>
        <p className="text-xl font-bold text-white">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  )
}

function formatNum(n) {
  if (!n) return '0'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n
}

export default function Home() {
  const { user } = useAuth()
  const { data: featured = [] } = useQuery({ queryKey: ['featured'], queryFn: getFeatured })
  const { data: recent } = useQuery({ queryKey: ['videos', { page: 1, per_page: 8 }], queryFn: () => getVideos({ page: 1, per_page: 8 }) })
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: getStats })

  const hero = featured[0]

  return (
    <div>
      {/* ── Hero ── */}
      <section className="relative min-h-[90vh] flex items-end overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          {hero ? (
            <img
              src={hero.youtube_id ? `https://img.youtube.com/vi/${hero.youtube_id}/maxresdefault.jpg` : hero.thumbnail_url}
              alt={hero.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-900 to-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d0d]/80 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pb-16 pt-32 w-full">
          <div className="max-w-2xl">
            {hero && (
              <div className="flex items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-orange-500/20 text-orange-400 border border-orange-500/30 px-3 py-1 rounded-full">
                  <MapPin size={11} /> {hero.location}
                </span>
                <span className="text-xs text-gray-400 uppercase tracking-wider">{hero.category}</span>
              </div>
            )}

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight text-white mb-4">
              {hero ? hero.title : 'Adventure Awaits on the Open Road'}
            </h1>
            <p className="text-gray-300 text-lg leading-relaxed mb-8 line-clamp-3">
              {hero?.description || 'Real travel stories, motorcycle adventures, and honest road diaries from explorers who live for the journey.'}
            </p>

            <div className="flex flex-wrap gap-3">
              {hero && (
                <Link to={`/videos/${hero.id}`} className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:-translate-y-0.5">
                  <Play size={18} fill="currentColor" /> Watch Now
                </Link>
              )}
              <Link to="/videos" className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white px-6 py-3 rounded-xl font-semibold border border-white/10 transition-all hover:-translate-y-0.5">
                All Videos <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-50">
          <div className="w-5 h-8 rounded-full border border-white/30 flex justify-center pt-1.5">
            <div className="w-1 h-2 bg-white rounded-full animate-bounce" />
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      {stats && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={Play} label="Videos" value={stats.total_videos} />
            <StatCard icon={Eye} label="Total Views" value={formatNum(stats.total_views)} />
            <StatCard icon={Users} label="Creators" value={stats.total_users} />
            <StatCard icon={Heart} label="Likes" value={formatNum(stats.total_likes)} />
          </div>
        </section>
      )}

      {/* ── Categories ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Browse by Category</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {CATEGORIES.map((c) => (
            <Link
              key={c.key}
              to={`/videos?category=${c.key}`}
              className="group bg-[#1a1a1a] hover:bg-orange-500/10 border border-white/5 hover:border-orange-500/30 rounded-2xl p-5 text-center transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-500/10"
            >
              <div className="text-3xl mb-2">{c.emoji}</div>
              <p className="font-semibold text-white text-sm group-hover:text-orange-400 transition-colors">{c.label}</p>
              <p className="text-xs text-gray-500 mt-1">{c.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured ── */}
      {featured.length > 1 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Featured Adventures</h2>
              <p className="text-sm text-gray-500 mt-1">Hand-picked by our editors</p>
            </div>
            <Link to="/videos?featured=true" className="text-sm text-orange-400 hover:text-orange-300 flex items-center gap-1 transition-colors">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.slice(1, 7).map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        </section>
      )}

      {/* ── Recent ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <TrendingUp size={22} className="text-orange-400" /> Latest Vlogs
            </h2>
            <p className="text-sm text-gray-500 mt-1">Fresh from the road</p>
          </div>
          <Link to="/videos" className="text-sm text-orange-400 hover:text-orange-300 flex items-center gap-1 transition-colors">
            See all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {(recent?.items || []).map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 p-10 text-center shadow-2xl shadow-orange-500/20">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-4 left-8 text-8xl">🏍️</div>
            <div className="absolute bottom-4 right-8 text-8xl">✈️</div>
          </div>
          <h2 className="relative text-3xl md:text-4xl font-extrabold text-white mb-3">Ready to Share Your Adventure?</h2>
          <p className="relative text-orange-100 mb-6 max-w-md mx-auto">
            {user
              ? `Welcome back, ${user.full_name || user.username}. Keep exploring.`
              : 'Join thousands of travellers and riders documenting their journeys on Wanderlust.'}
          </p>
          <Link
            to={user ? '/videos' : '/register'}
            className="inline-flex items-center gap-2 bg-white text-orange-600 hover:bg-orange-50 px-8 py-3 rounded-xl font-bold transition-all hover:-translate-y-0.5 shadow-lg"
          >
            {user ? 'Browse Videos' : 'Start Your Journey'} <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  )
}
