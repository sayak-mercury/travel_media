import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getNotifications, markAllRead, markRead } from '../api/notifications'
import { useAuth } from '../context/AuthContext'
import { useNavigate, Link } from 'react-router-dom'
import { Bell, Heart, MessageSquare, UserPlus, CheckCheck } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const ICONS = {
  like: <Heart size={14} className="text-red-400" />,
  comment: <MessageSquare size={14} className="text-blue-400" />,
  follow: <UserPlus size={14} className="text-emerald-400" />,
}

const COLORS = {
  like: 'bg-red-500/10',
  comment: 'bg-blue-500/10',
  follow: 'bg-emerald-500/10',
}

export default function Notifications() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: notifs = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    enabled: !!user,
  })

  const readMut = useMutation({
    mutationFn: (id) => markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: ['unreadCount'] })
    },
  })

  const readAllMut = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: ['unreadCount'] })
      toast.success('All marked as read')
    },
  })

  if (!user) { navigate('/login'); return null }

  const unread = notifs.filter((n) => !n.is_read).length

  function getLink(n) {
    if (n.video_id) return `/videos/${n.video_id}`
    if (n.post_id) return `/posts/${n.post_id}`
    if (n.actor?.username) return `/profile/${n.actor.username}`
    return null
  }

  function getMessage(n) {
    const actor = n.actor?.full_name || n.actor?.username || 'Someone'
    if (n.type === 'like' && n.video_id) return `${actor} liked your video`
    if (n.type === 'like' && n.post_id) return `${actor} liked your post`
    if (n.type === 'comment' && n.video_id) return `${actor} commented on your video`
    if (n.type === 'comment' && n.post_id) return `${actor} commented on your post`
    if (n.type === 'follow') return `${actor} started following you`
    return `${actor} interacted with your content`
  }

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Notifications</h1>
            {unread > 0 && (
              <p className="text-sm text-gray-400 mt-0.5">{unread} unread</p>
            )}
          </div>
          {unread > 0 && (
            <button
              onClick={() => readAllMut.mutate()}
              disabled={readAllMut.isPending}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              <CheckCheck size={15} /> Mark all read
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="h-16 bg-[#1a1a1a] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : notifs.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-[#1a1a1a] flex items-center justify-center mx-auto mb-4">
              <Bell size={28} className="text-gray-600" />
            </div>
            <h3 className="text-white font-semibold mb-1">All caught up</h3>
            <p className="text-gray-500 text-sm">New activity from people you follow will show here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifs.map((n) => {
              const link = getLink(n)
              const message = getMessage(n)
              const Wrapper = link ? Link : 'div'
              return (
                <Wrapper
                  key={n.id}
                  to={link}
                  onClick={() => !n.is_read && readMut.mutate(n.id)}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                    n.is_read
                      ? 'bg-[#1a1a1a] border-white/5 hover:border-white/10'
                      : 'bg-[#1a1a1a] border-orange-500/20 hover:border-orange-500/40'
                  }`}
                >
                  {/* Actor avatar */}
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-orange-500/20 border border-orange-500/20">
                      {n.actor?.avatar_url
                        ? <img src={n.actor.avatar_url} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-orange-400 text-sm font-bold">
                            {n.actor?.username?.[0]?.toUpperCase() || '?'}
                          </div>}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center ${COLORS[n.type] || 'bg-gray-500/20'}`}>
                      {ICONS[n.type] || <Bell size={12} />}
                    </div>
                  </div>

                  {/* Message */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${n.is_read ? 'text-gray-300' : 'text-white font-medium'}`}>
                      {message}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </p>
                  </div>

                  {/* Unread dot */}
                  {!n.is_read && (
                    <div className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                  )}
                </Wrapper>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
