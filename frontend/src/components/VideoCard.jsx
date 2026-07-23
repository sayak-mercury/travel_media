import { Link } from 'react-router-dom'
import { Eye, Heart, MessageCircle, MapPin, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const CATEGORY_COLORS = {
  riding: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  travel: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  adventure: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  gear: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  tips: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
}

function formatViews(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n
}

export default function VideoCard({ video, featured = false }) {
  const thumb = video.youtube_id
    ? `https://img.youtube.com/vi/${video.youtube_id}/maxresdefault.jpg`
    : video.thumbnail_url || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop'

  return (
    <Link to={`/videos/${video.id}`} className={`group block bg-[#1a1a1a] rounded-2xl overflow-hidden border border-white/5 hover:border-orange-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-orange-500/10 hover:-translate-y-1 ${featured ? 'md:col-span-2' : ''}`}>
      {/* Thumbnail */}
      <div className={`relative overflow-hidden ${featured ? 'aspect-video md:aspect-[21/9]' : 'aspect-video'}`}>
        <img
          src={thumb}
          alt={video.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => { e.target.src = video.thumbnail_url || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* Duration badge */}
        {video.duration && (
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-0.5 rounded font-mono">
            {video.duration}
          </span>
        )}

        {/* Featured badge */}
        {video.is_featured && (
          <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Featured
          </span>
        )}

        {/* Pending / rejected badge (own content) */}
        {video.moderation_status === 'pending' && (
          <span className="absolute top-2 left-2 bg-yellow-500/90 text-black text-xs px-2 py-0.5 rounded-full font-medium">
            Under review
          </span>
        )}
        {video.moderation_status === 'rejected' && (
          <span className="absolute top-2 left-2 bg-red-500/90 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Rejected
          </span>
        )}

        {/* Category */}
        <span className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full border font-medium ${CATEGORY_COLORS[video.category] || CATEGORY_COLORS.travel}`}>
          {video.category}
        </span>

        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-14 h-14 bg-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/40">
            <div className="w-0 h-0 border-t-[8px] border-b-[8px] border-l-[14px] border-transparent border-l-white ml-1" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Location */}
        {video.location && (
          <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
            <MapPin size={11} />
            <span>{video.location}</span>
          </div>
        )}

        {/* Title */}
        <h3 className="font-semibold text-white text-sm leading-snug line-clamp-2 group-hover:text-orange-300 transition-colors mb-2">
          {video.title}
        </h3>

        {/* Author + stats */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full overflow-hidden bg-orange-500/20 shrink-0">
              {video.author?.avatar_url
                ? <img src={video.author.avatar_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xs font-bold">
                    {video.author?.username?.[0]?.toUpperCase()}
                  </div>
              }
            </div>
            <span className="text-xs text-gray-400">{video.author?.full_name || video.author?.username}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><Eye size={11} /> {formatViews(video.views)}</span>
            <span className="flex items-center gap-1"><Heart size={11} /> {video.like_count}</span>
            <span className="flex items-center gap-1"><MessageCircle size={11} /> {video.comment_count}</span>
          </div>
        </div>

        <p className="text-xs text-gray-600 mt-2">
          {formatDistanceToNow(new Date(video.created_at), { addSuffix: true })}
        </p>
      </div>
    </Link>
  )
}
