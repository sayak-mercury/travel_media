import { Link } from 'react-router-dom'
import { Eye, Heart, MessageCircle, MapPin, Clock, Images } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const CATEGORY_COLORS = {
  riding: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  travel: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  adventure: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  gear: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  tips: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
}

const CATEGORY_GRADIENTS = {
  riding: 'from-blue-900/60 to-blue-800/20',
  travel: 'from-emerald-900/60 to-emerald-800/20',
  adventure: 'from-orange-900/60 to-orange-800/20',
  gear: 'from-purple-900/60 to-purple-800/20',
  tips: 'from-yellow-900/60 to-yellow-800/20',
}

export default function PostCard({ post }) {
  const excerpt = post.content?.slice(0, 160).replace(/#+\s/g, '').trim()

  return (
    <Link
      to={`/posts/${post.id}`}
      className="group block bg-[#1a1a1a] rounded-2xl overflow-hidden border border-white/5 hover:border-orange-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-orange-500/10 hover:-translate-y-1"
    >
      {/* Cover */}
      <div className="relative aspect-video overflow-hidden">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${CATEGORY_GRADIENTS[post.category] || 'from-gray-900/60 to-gray-800/20'} flex items-center justify-center`}>
            <span className="text-5xl opacity-30">✍️</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

        {post.is_featured && (
          <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Featured
          </span>
        )}
        {post.moderation_status === 'pending' && (
          <span className="absolute top-2 left-2 bg-yellow-500/90 text-black text-xs px-2 py-0.5 rounded-full font-medium">
            Under review
          </span>
        )}
        {post.moderation_status === 'rejected' && (
          <span className="absolute top-2 left-2 bg-red-500/90 text-white text-xs px-2 py-0.5 rounded-full font-medium">
            Rejected
          </span>
        )}
        <span className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full border font-medium ${CATEGORY_COLORS[post.category] || CATEGORY_COLORS.travel}`}>
          {post.category}
        </span>
        <div className="absolute bottom-2 right-2 flex items-center gap-2">
          {post.images?.length > 0 && (
            <span className="flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-0.5 rounded">
              <Images size={10} /> {post.images.length}
            </span>
          )}
          <span className="flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-0.5 rounded">
            <Clock size={10} /> {post.read_time} min read
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {post.location && (
          <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
            <MapPin size={11} /> {post.location}
          </div>
        )}

        <h3 className="font-semibold text-white text-sm leading-snug line-clamp-2 group-hover:text-orange-300 transition-colors mb-2">
          {post.title}
        </h3>

        {excerpt && (
          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-3">{excerpt}…</p>
        )}

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full overflow-hidden bg-orange-500/20 shrink-0">
              {post.author?.avatar_url
                ? <img src={post.author.avatar_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xs font-bold">
                    {post.author?.username?.[0]?.toUpperCase()}
                  </div>
              }
            </div>
            <span className="text-xs text-gray-400">{post.author?.full_name || post.author?.username}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><Eye size={11} /> {post.views}</span>
            <span className="flex items-center gap-1"><Heart size={11} /> {post.like_count}</span>
            <span className="flex items-center gap-1"><MessageCircle size={11} /> {post.comment_count}</span>
          </div>
        </div>

        <p className="text-xs text-gray-600 mt-2">
          {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
        </p>
      </div>
    </Link>
  )
}
