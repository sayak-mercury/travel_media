import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getVideo, likeVideo, checkLiked, getVideos } from '../api/videos'
import { useAuth } from '../context/AuthContext'
import VideoPlayer from '../components/VideoPlayer'
import Comments from '../components/Comments'
import VideoCard from '../components/VideoCard'
import { Heart, Eye, MapPin, Share2, Calendar, Tag, User, ArrowLeft, Clock, XCircle } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'

const CATEGORY_COLORS = {
  riding: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  travel: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  adventure: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  gear: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  tips: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
}

export default function VideoDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const qc = useQueryClient()

  const { data: video, isLoading } = useQuery({ queryKey: ['video', id], queryFn: () => getVideo(id) })
  const { data: liked } = useQuery({ queryKey: ['liked', id], queryFn: () => checkLiked(id) })
  const { data: related } = useQuery({
    queryKey: ['videos', { category: video?.category, page: 1, per_page: 4 }],
    queryFn: () => getVideos({ category: video?.category, page: 1, per_page: 4 }),
    enabled: !!video,
  })

  const likeMut = useMutation({
    mutationFn: () => likeVideo(id),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['liked', id] })
      qc.invalidateQueries({ queryKey: ['video', id] })
      toast.success(data.liked ? 'Added to likes!' : 'Removed from likes')
    },
    onError: () => toast.error('Sign in to like videos'),
  })

  function handleShare() {
    navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied to clipboard!')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pt-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 animate-pulse">
          <div className="aspect-video bg-[#1a1a1a] rounded-2xl mb-6" />
          <div className="h-8 bg-white/5 rounded w-3/4 mb-4" />
          <div className="h-4 bg-white/5 rounded w-1/2" />
        </div>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🗺️</div>
          <h2 className="text-xl font-bold text-white mb-2">Video not found</h2>
          <Link to="/videos" className="text-orange-400 hover:underline text-sm">Back to videos</Link>
        </div>
      </div>
    )
  }

  const thumb = video.youtube_id
    ? `https://img.youtube.com/vi/${video.youtube_id}/maxresdefault.jpg`
    : video.thumbnail_url

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* Back */}
        <Link to="/videos" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6">
          <ArrowLeft size={16} /> Back to videos
        </Link>

        {/* Moderation status banner (author or admin only) */}
        {video.moderation_status === 'pending' && (user?.id === video.author_id || user?.is_admin) && (
          <div className="flex items-center gap-3 mb-6 px-4 py-3 bg-yellow-500/10 border border-yellow-500/25 rounded-xl text-yellow-400 text-sm">
            <Clock size={16} className="shrink-0" />
            <span><strong>Under review.</strong> This video is pending admin approval and is not yet visible to others.</span>
          </div>
        )}
        {video.moderation_status === 'rejected' && (user?.id === video.author_id || user?.is_admin) && (
          <div className="flex items-center gap-3 mb-6 px-4 py-3 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-sm">
            <XCircle size={16} className="shrink-0" />
            <span><strong>Content rejected.</strong> This video was not approved and is not visible to others.</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main */}
          <div className="lg:col-span-2">
            <VideoPlayer youtubeId={video.youtube_id} videoUrl={video.video_url} title={video.title} />

            {/* Title & meta */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${CATEGORY_COLORS[video.category] || ''}`}>
                  {video.category}
                </span>
                {video.location && (
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <MapPin size={11} /> {video.location}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight mb-4">
                {video.title}
              </h1>

              {/* Author + actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/30">
                    {video.author?.avatar_url
                      ? <img src={video.author.avatar_url} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-orange-400 font-bold">
                          {video.author?.username?.[0]?.toUpperCase()}
                        </div>}
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">{video.author?.full_name || video.author?.username}</p>
                    <p className="text-xs text-gray-500">@{video.author?.username}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-sm text-gray-400">
                    <Eye size={15} /> {video.views.toLocaleString()} views
                  </div>
                  <button
                    onClick={() => user ? likeMut.mutate() : toast.error('Sign in to like')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all ${liked?.liked ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 border border-white/5'}`}
                  >
                    <Heart size={15} fill={liked?.liked ? 'currentColor' : 'none'} />
                    {video.like_count}
                  </button>
                  <button
                    onClick={handleShare}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5 transition-all"
                  >
                    <Share2 size={15} /> Share
                  </button>
                </div>
              </div>

              {/* Meta details */}
              <div className="flex flex-wrap gap-4 py-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5"><Calendar size={12} /> {format(new Date(video.created_at), 'MMMM d, yyyy')}</span>
                {video.duration && <span className="flex items-center gap-1.5">⏱ {video.duration}</span>}
                {video.tags && (
                  <span className="flex items-center gap-1.5">
                    <Tag size={12} /> {video.tags.split(',').map(t => t.trim()).map(t => `#${t}`).join(' ')}
                  </span>
                )}
              </div>

              {/* Description */}
              {video.description && (
                <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5 mt-2">
                  <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{video.description}</p>
                  {video.author?.bio && (
                    <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-orange-500/20 shrink-0">
                        {video.author.avatar_url
                          ? <img src={video.author.avatar_url} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xs font-bold">{video.author.username[0].toUpperCase()}</div>}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-white">{video.author.full_name || video.author.username}</p>
                        <p className="text-xs text-gray-500">{video.author.bio}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Comments */}
            <div className="border-t border-white/5 mt-8 pt-2">
              <Comments videoId={id} />
            </div>
          </div>

          {/* Sidebar: Related */}
          <div>
            <h3 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider text-gray-400">
              More {video.category} videos
            </h3>
            <div className="space-y-4">
              {(related?.items || [])
                .filter(v => v.id !== video.id)
                .slice(0, 4)
                .map(v => (
                  <Link key={v.id} to={`/videos/${v.id}`} className="group flex gap-3 hover:bg-white/5 rounded-xl p-2 -mx-2 transition-colors">
                    <div className="w-28 aspect-video rounded-lg overflow-hidden shrink-0">
                      <img
                        src={v.youtube_id ? `https://img.youtube.com/vi/${v.youtube_id}/mqdefault.jpg` : v.thumbnail_url}
                        alt={v.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => { e.target.src = v.thumbnail_url || '' }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white leading-snug line-clamp-2 group-hover:text-orange-300 transition-colors">{v.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{v.author?.username}</p>
                      <p className="text-xs text-gray-600">{formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}</p>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
