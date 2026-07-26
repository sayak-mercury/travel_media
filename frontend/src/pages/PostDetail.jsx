import { useState, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getPost, likePost, checkPostLiked, getPostComments, addPostComment, deletePostComment, deletePost } from '../api/posts'
import { useAuth } from '../context/AuthContext'
import { Heart, Eye, MapPin, Share2, Clock, ArrowLeft, Trash2, Send, XCircle, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'

const CATEGORY_COLORS = {
  riding: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  travel: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  adventure: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  gear: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  tips: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
}

function SimpleContent({ text }) {
  const paragraphs = text.split(/\n\n+/)
  return (
    <div className="space-y-4">
      {paragraphs.map((para, i) => {
        if (para.startsWith('# ')) return <h1 key={i} className="text-3xl font-extrabold text-white mt-8 mb-2">{para.slice(2)}</h1>
        if (para.startsWith('## ')) return <h2 key={i} className="text-2xl font-bold text-white mt-6 mb-2">{para.slice(3)}</h2>
        if (para.startsWith('### ')) return <h3 key={i} className="text-xl font-bold text-white mt-4 mb-2">{para.slice(4)}</h3>
        return (
          <p key={i} className="text-gray-300 leading-relaxed whitespace-pre-wrap">
            {para}
          </p>
        )
      })}
    </div>
  )
}

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [comment, setComment] = useState('')
  const [lightbox, setLightbox] = useState(null) // index into post.images

  const closeLightbox = useCallback(() => setLightbox(null), [])
  const prevImage = useCallback((total) => setLightbox((i) => (i > 0 ? i - 1 : total - 1)), [])
  const nextImage = useCallback((total) => setLightbox((i) => (i < total - 1 ? i + 1 : 0)), [])

  const { data: post, isLoading } = useQuery({ queryKey: ['post', id], queryFn: () => getPost(id) })
  const { data: liked } = useQuery({ queryKey: ['postLiked', id], queryFn: () => checkPostLiked(id) })
  const { data: comments = [] } = useQuery({ queryKey: ['postComments', id], queryFn: () => getPostComments(id) })

  const likeMut = useMutation({
    mutationFn: () => likePost(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['postLiked', id] })
      qc.invalidateQueries({ queryKey: ['post', id] })
    },
    onError: () => toast.error('Sign in to like posts'),
  })

  const commentMut = useMutation({
    mutationFn: (content) => addPostComment(id, content),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['postComments', id] })
      qc.invalidateQueries({ queryKey: ['post', id] })
      setComment('')
    },
    onError: () => toast.error('Sign in to comment'),
  })

  const deleteCommentMut = useMutation({
    mutationFn: (cid) => deletePostComment(id, cid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['postComments', id] }),
  })

  const deletePostMut = useMutation({
    mutationFn: () => deletePost(id),
    onSuccess: () => { toast.success('Post deleted'); navigate('/posts') },
  })

  function handleComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    if (!user) { toast.error('Sign in to comment'); return }
    commentMut.mutate(comment.trim())
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied!')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pt-20 animate-pulse">
        <div className="max-w-3xl mx-auto px-4 py-10">
          <div className="h-64 bg-[#1a1a1a] rounded-2xl mb-8" />
          <div className="h-8 bg-white/5 rounded w-3/4 mb-4" />
          <div className="space-y-3">
            {Array(6).fill(0).map((_, i) => <div key={i} className="h-4 bg-white/5 rounded" />)}
          </div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">📝</div>
          <h2 className="text-xl font-bold text-white mb-2">Post not found</h2>
          <Link to="/posts" className="text-orange-400 hover:underline text-sm">Back to posts</Link>
        </div>
      </div>
    )
  }

  const isOwner = user?.id === post.author_id || user?.is_admin

  return (
    <div className="min-h-screen pt-20">
      {/* Cover */}
      {post.cover_image_url && (
        <div className="relative h-64 sm:h-96 overflow-hidden">
          <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/30 to-transparent" />
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <Link to="/posts" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6">
          <ArrowLeft size={16} /> Back to posts
        </Link>

        {/* Moderation status banner (author or admin only) */}
        {post.moderation_status === 'pending' && (user?.id === post.author_id || user?.is_admin) && (
          <div className="flex items-center gap-3 mb-6 px-4 py-3 bg-yellow-500/10 border border-yellow-500/25 rounded-xl text-yellow-400 text-sm">
            <Clock size={16} className="shrink-0" />
            <span><strong>Under review.</strong> This post is pending admin approval and is not yet visible to others.</span>
          </div>
        )}
        {post.moderation_status === 'rejected' && (user?.id === post.author_id || user?.is_admin) && (
          <div className="flex items-center gap-3 mb-6 px-4 py-3 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-sm">
            <XCircle size={16} className="shrink-0" />
            <span><strong>Content rejected.</strong> This post was not approved and is not visible to others.</span>
          </div>
        )}

        {/* Category + location */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${CATEGORY_COLORS[post.category] || ''}`}>
            {post.category}
          </span>
          {post.location && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <MapPin size={11} /> {post.location}
            </span>
          )}
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Clock size={11} /> {post.read_time} min read
          </span>
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight mb-6">
          {post.title}
        </h1>

        {/* Author + actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-white/5 mb-8">
          <Link to={`/profile/${post.author?.username}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/30">
              {post.author?.avatar_url
                ? <img src={post.author.avatar_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-orange-400 font-bold">
                    {post.author?.username?.[0]?.toUpperCase()}
                  </div>}
            </div>
            <div>
              <p className="font-semibold text-white text-sm">{post.author?.full_name || post.author?.username}</p>
              <p className="text-xs text-gray-500">@{post.author?.username} · {format(new Date(post.created_at), 'MMM d, yyyy')}</p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-sm text-gray-400">
              <Eye size={14} /> {post.views}
            </div>
            <button
              onClick={() => user ? likeMut.mutate() : toast.error('Sign in to like')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${liked?.liked ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 border border-white/5'}`}
            >
              <Heart size={14} fill={liked?.liked ? 'currentColor' : 'none'} /> {post.like_count}
            </button>
            <button onClick={handleShare} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5 transition-all">
              <Share2 size={14} />
            </button>
            {isOwner && (
              <>
                <Link to={`/posts/${id}/edit`} className="px-3 py-1.5 rounded-xl text-sm bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5 transition-all">
                  Edit
                </Link>
                <button
                  onClick={() => { if (confirm('Delete this post?')) deletePostMut.mutate() }}
                  className="p-1.5 rounded-xl bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 border border-white/5 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tags */}
        {post.tags && (
          <div className="flex flex-wrap gap-2 mb-8">
            {post.tags.split(',').map((t) => (
              <span key={t} className="text-xs bg-white/5 text-gray-400 px-3 py-1 rounded-full border border-white/5">
                #{t.trim()}
              </span>
            ))}
          </div>
        )}

        {/* Body */}
        <article className="prose-invert max-w-none mb-12">
          <SimpleContent text={post.content} />
        </article>

        {/* Photo gallery */}
        {post.images?.length > 0 && (
          <section className="mb-12">
            <h2 className="text-base font-bold text-white mb-4">
              Photos <span className="text-gray-500 font-normal text-sm">({post.images.length})</span>
            </h2>
            <div className={`grid gap-2 ${post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
              {post.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setLightbox(i)}
                  className="relative overflow-hidden rounded-xl aspect-square group focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <img
                    src={img.url}
                    alt={`Photo ${i + 1}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Lightbox */}
        {lightbox !== null && post.images?.length > 0 && (
          <div
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
            onClick={closeLightbox}
          >
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
            {post.images.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prevImage(post.images.length) }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-2"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); nextImage(post.images.length) }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full p-2"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
            <img
              src={post.images[lightbox].url}
              alt={`Photo ${lightbox + 1}`}
              className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl"
              onClick={(e) => e.stopPropagation()}
            />
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/50 text-sm">
              {lightbox + 1} / {post.images.length}
            </p>
          </div>
        )}

        {/* Author bio card */}
        <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5 mb-12">
          <Link to={`/profile/${post.author?.username}`} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/30 shrink-0">
              {post.author?.avatar_url
                ? <img src={post.author.avatar_url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xl font-bold">
                    {post.author?.username?.[0]?.toUpperCase()}
                  </div>}
            </div>
            <div>
              <p className="font-semibold text-white">{post.author?.full_name || post.author?.username}</p>
              <p className="text-xs text-gray-500">@{post.author?.username}</p>
              {post.author?.bio && <p className="text-sm text-gray-400 mt-1">{post.author.bio}</p>}
            </div>
          </Link>
        </div>

        {/* Comments */}
        <section>
          <h2 className="text-lg font-bold text-white mb-5">
            {comments.length} Comment{comments.length !== 1 ? 's' : ''}
          </h2>

          {user ? (
            <form onSubmit={handleComment} className="flex gap-3 mb-6">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/30 shrink-0 mt-1">
                {user.avatar_url
                  ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xs font-bold">{user.username[0].toUpperCase()}</div>}
              </div>
              <div className="flex-1 flex gap-2">
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!comment.trim() || commentMut.isPending}
                  className="px-4 py-2.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-white rounded-xl transition-colors"
                >
                  <Send size={15} />
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-gray-500 mb-6">
              <Link to="/login" className="text-orange-400 hover:underline">Sign in</Link> to comment
            </p>
          )}

          <div className="space-y-4">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/30 shrink-0">
                  {c.author?.avatar_url
                    ? <img src={c.author.avatar_url} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-orange-400 text-xs font-bold">{c.author?.username?.[0]?.toUpperCase()}</div>}
                </div>
                <div className="flex-1 bg-[#1a1a1a] rounded-xl p-3 border border-white/5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-white">{c.author?.username}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                      {(user?.id === c.author?.id || user?.is_admin) && (
                        <button onClick={() => deleteCommentMut.mutate(c.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-300">{c.content}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
