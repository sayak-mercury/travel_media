import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sendFriendRequest, acceptRequest, rejectRequest, unfriend, getFriendStatus } from '../api/friends'
import { useAuth } from '../context/AuthContext'
import { UserPlus, UserCheck, UserX, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

export default function FriendButton({ username, className = '' }) {
  const { user } = useAuth()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['friendStatus', username],
    queryFn: () => getFriendStatus(username),
    enabled: !!user && user.username !== username,
  })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['friendStatus', username] })
    qc.invalidateQueries({ queryKey: ['friends'] })
    qc.invalidateQueries({ queryKey: ['friendRequests'] })
  }

  const addMut = useMutation({
    mutationFn: () => sendFriendRequest(username),
    onSuccess: () => { toast.success('Friend request sent!'); invalidate() },
    onError: (e) => toast.error(e.response?.data?.detail || 'Could not send request'),
  })

  const acceptMut = useMutation({
    mutationFn: (id) => acceptRequest(id),
    onSuccess: () => { toast.success('You are now friends!'); invalidate() },
  })

  const rejectMut = useMutation({
    mutationFn: (id) => rejectRequest(id),
    onSuccess: () => { toast.success('Request declined'); invalidate() },
  })

  const unfriendMut = useMutation({
    mutationFn: () => unfriend(username),
    onSuccess: () => { toast.success('Unfriended'); invalidate() },
  })

  if (!user || user.username === username || isLoading) return null

  const status = data?.status || 'none'

  const base = `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all shrink-0 ${className}`

  if (status === 'friends') {
    return (
      <button
        onClick={() => { if (confirm(`Unfriend @${username}?`)) unfriendMut.mutate() }}
        className={`${base} bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20`}
      >
        <UserCheck size={14} /> Friends
      </button>
    )
  }

  if (status === 'pending_sent') {
    return (
      <button disabled className={`${base} bg-white/5 text-gray-500 border border-white/5 cursor-not-allowed`}>
        <Clock size={14} /> Requested
      </button>
    )
  }

  if (status === 'pending_received') {
    // The friendship row is needed for accept/reject — fetch from requests
    return (
      <PendingReceivedButtons username={username} base={base} acceptMut={acceptMut} rejectMut={rejectMut} />
    )
  }

  return (
    <button
      onClick={() => addMut.mutate()}
      disabled={addMut.isPending}
      className={`${base} bg-white/5 text-gray-300 border border-white/10 hover:bg-emerald-500/10 hover:text-emerald-400 hover:border-emerald-500/20`}
    >
      <UserPlus size={14} /> Add Friend
    </button>
  )
}

function PendingReceivedButtons({ username, base, acceptMut, rejectMut }) {
  const { data: requests = [] } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: () => import('../api/friends').then(m => m.getFriendRequests()),
  })
  const req = requests.find(r => r.requester?.username === username)
  if (!req) return null

  return (
    <div className="flex gap-1.5">
      <button
        onClick={() => acceptMut.mutate(req.id)}
        disabled={acceptMut.isPending}
        className={`${base} bg-orange-500 text-white hover:bg-orange-400 border border-transparent`}
      >
        <UserCheck size={14} /> Accept
      </button>
      <button
        onClick={() => rejectMut.mutate(req.id)}
        disabled={rejectMut.isPending}
        className={`${base} bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 border border-white/10`}
      >
        <UserX size={14} />
      </button>
    </div>
  )
}
