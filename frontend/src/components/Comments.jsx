import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getComments, addComment, deleteComment } from '../api/videos'
import { useAuth } from '../context/AuthContext'
import { Trash2, Send, MessageCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function Comments({ videoId }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [text, setText] = useState('')

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['comments', videoId],
    queryFn: () => getComments(videoId),
  })

  const addMut = useMutation({
    mutationFn: () => addComment(videoId, text.trim()),
    onSuccess: () => {
      setText('')
      qc.invalidateQueries({ queryKey: ['comments', videoId] })
      qc.invalidateQueries({ queryKey: ['video', videoId] })
      toast.success('Comment posted!')
    },
    onError: () => toast.error('Failed to post comment'),
  })

  const delMut = useMutation({
    mutationFn: (cid) => deleteComment(videoId, cid),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', videoId] })
      toast.success('Comment deleted')
    },
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    if (!user) { toast.error('Sign in to comment'); return }
    addMut.mutate()
  }

  return (
    <div className="mt-8">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-6">
        <MessageCircle size={20} className="text-orange-400" />
        {comments.length} Comment{comments.length !== 1 ? 's' : ''}
      </h3>

      {/* Compose */}
      {user ? (
        <form onSubmit={handleSubmit} className="flex gap-3 mb-8">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-orange-500/20 flex items-center justify-center shrink-0 border border-orange-500/30">
            {user.avatar_url
              ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              : <span className="text-orange-400 text-sm font-bold">{user.username[0].toUpperCase()}</span>}
          </div>
          <div className="flex-1 flex gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share your thoughts..."
              rows={2}
              className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 resize-none"
            />
            <button
              type="submit"
              disabled={addMut.isPending || !text.trim()}
              className="px-4 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-white rounded-xl transition-colors self-end"
            >
              <Send size={16} />
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-gray-500 mb-6">
          <a href="/login" className="text-orange-400 hover:underline">Sign in</a> to leave a comment.
        </p>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse flex gap-3">
              <div className="w-9 h-9 rounded-full bg-white/5 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-white/5 rounded w-24" />
                <div className="h-4 bg-white/5 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-gray-600">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-6">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3 group">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-orange-500/20 flex items-center justify-center shrink-0">
                {c.author?.avatar_url
                  ? <img src={c.author.avatar_url} alt="" className="w-full h-full object-cover" />
                  : <span className="text-orange-400 text-sm font-bold">{c.author?.username?.[0]?.toUpperCase()}</span>}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-white">{c.author?.username}</span>
                  <span className="text-xs text-gray-600">
                    {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed">{c.content}</p>
              </div>
              {(user?.id === c.author?.id || user?.is_admin) && (
                <button
                  onClick={() => delMut.mutate(c.id)}
                  className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all self-start mt-1"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
