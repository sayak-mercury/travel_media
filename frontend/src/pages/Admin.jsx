import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getVideos, createVideo, deleteVideo, updateVideo, getStats, approveVideo, rejectVideo } from '../api/videos'
import { approvePost, rejectPost } from '../api/posts'
import { getPendingQueue } from '../api/admin'
import { useAuth } from '../context/AuthContext'
import { Navigate, Link } from 'react-router-dom'
import {
  Plus, Trash2, Edit, Eye, Heart, MessageCircle,
  LayoutDashboard, Video, TrendingUp, Users, X, Check, Clock, FileText
} from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIES = ['travel', 'riding', 'adventure', 'gear', 'tips']

function StatTile({ icon: Icon, label, value, color = 'orange' }) {
  const colors = {
    orange: 'text-orange-400 bg-orange-500/10',
    blue: 'text-blue-400 bg-blue-500/10',
    green: 'text-emerald-400 bg-emerald-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
  }
  return (
    <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <p className="text-2xl font-extrabold text-white">{value ?? '—'}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  )
}

function VideoForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial || {
    title: '', description: '', youtube_id: '', thumbnail_url: '',
    duration: '', category: 'travel', tags: '', location: '',
    is_featured: false, is_published: true,
  })

  function f(key, val) { setForm(p => ({ ...p, [key]: val })) }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1a1a1a] rounded-2xl w-full max-w-lg border border-white/10 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h3 className="font-semibold text-white">{initial ? 'Edit Video' : 'Add New Video'}</h3>
          <button onClick={onCancel} className="text-gray-500 hover:text-white"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          {[
            ['title', 'Title *', 'text', 'Riding the Karakoram Highway...'],
            ['youtube_id', 'YouTube ID', 'text', 'dQw4w9WgXcQ'],
            ['thumbnail_url', 'Thumbnail URL', 'url', 'https://...'],
            ['duration', 'Duration', 'text', '22:14'],
            ['location', 'Location', 'text', 'Ladakh, India'],
            ['tags', 'Tags (comma separated)', 'text', 'ladakh,himalaya,india'],
          ].map(([key, label, type, ph]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
              <input
                type={type}
                value={form[key] || ''}
                onChange={(e) => f(key, e.target.value)}
                placeholder={ph}
                className="w-full bg-[#111] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500"
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => f('description', e.target.value)}
              rows={3}
              placeholder="Describe the adventure..."
              className="w-full bg-[#111] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => f('category', e.target.value)}
              className="w-full bg-[#111] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="flex gap-4">
            {[['is_featured', 'Featured'], ['is_published', 'Published']].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                <div
                  onClick={() => f(key, !form[key])}
                  className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${form[key] ? 'bg-orange-500' : 'bg-white/10'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${form[key] ? 'left-4' : 'left-0.5'}`} />
                </div>
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-3 p-5 border-t border-white/5">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-sm text-gray-400 hover:bg-white/5 transition-colors">Cancel</button>
          <button onClick={() => onSave(form)} className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-sm text-white font-medium transition-colors">
            {initial ? 'Save Changes' : 'Create Video'}
          </button>
        </div>
      </div>
    </div>
  )
}

const STATUS_BADGE = {
  pending: 'text-yellow-400 bg-yellow-500/10',
  approved: 'text-emerald-400 bg-emerald-500/10',
  rejected: 'text-red-400 bg-red-500/10',
}

export default function Admin() {
  const { user, isAdmin } = useAuth()
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [tab, setTab] = useState('videos') // 'videos' | 'pending'

  if (!user) return <Navigate to="/login" />
  if (!isAdmin) return <Navigate to="/" />

  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: getStats })
  const { data: videos } = useQuery({
    queryKey: ['admin-videos'],
    queryFn: () => getVideos({ page: 1, per_page: 50 }),
  })
  const { data: pending, isLoading: pendingLoading } = useQuery({
    queryKey: ['admin-pending'],
    queryFn: getPendingQueue,
    enabled: tab === 'pending',
  })

  const createMut = useMutation({
    mutationFn: createVideo,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-videos'] }); setModal(null); toast.success('Video created!') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to create'),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateVideo(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-videos'] }); setModal(null); toast.success('Video updated!') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to update'),
  })

  const deleteMut = useMutation({
    mutationFn: deleteVideo,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-videos'] }); toast.success('Deleted') },
  })

  const approveVideoMut = useMutation({
    mutationFn: approveVideo,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pending'] }); toast.success('Video approved and published!') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  })

  const rejectVideoMut = useMutation({
    mutationFn: rejectVideo,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pending'] }); toast.success('Video rejected') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  })

  const approvePostMut = useMutation({
    mutationFn: approvePost,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pending'] }); toast.success('Post approved and published!') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  })

  const rejectPostMut = useMutation({
    mutationFn: rejectPost,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pending'] }); toast.success('Post rejected') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  })

  function handleSave(form) {
    if (typeof modal === 'object' && modal?.id) {
      updateMut.mutate({ id: modal.id, data: form })
    } else {
      createMut.mutate(form)
    }
  }

  const pendingCount = (pending?.videos?.length || 0) + (pending?.posts?.length || 0)

  return (
    <div className="min-h-screen pt-20 bg-[#0d0d0d]">
      {modal && (
        <VideoForm
          initial={typeof modal === 'object' ? modal : undefined}
          onSave={handleSave}
          onCancel={() => setModal(null)}
        />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <LayoutDashboard size={20} className="text-orange-400" />
              <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
            </div>
            <p className="text-sm text-gray-500">Welcome back, {user.username}</p>
          </div>
          <button
            onClick={() => setModal('create')}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-orange-500/20 hover:-translate-y-0.5"
          >
            <Plus size={16} /> Add Video
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <StatTile icon={Video} label="Total Videos" value={stats?.total_videos} color="orange" />
          <StatTile icon={Eye} label="Total Views" value={stats?.total_views?.toLocaleString()} color="blue" />
          <StatTile icon={Users} label="Users" value={stats?.total_users} color="green" />
          <StatTile icon={MessageCircle} label="Comments" value={stats?.total_comments} color="purple" />
          <StatTile icon={Heart} label="Likes" value={stats?.total_likes} color="orange" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-[#1a1a1a] rounded-xl p-1 border border-white/5 w-fit">
          <button
            onClick={() => setTab('videos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === 'videos' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Video size={14} /> All Videos
          </button>
          <button
            onClick={() => setTab('pending')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === 'pending' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Clock size={14} /> Pending Review
            {tab !== 'pending' && pendingCount > 0 && (
              <span className="bg-yellow-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </button>
        </div>

        {/* Videos tab */}
        {tab === 'videos' && (
          <div className="bg-[#1a1a1a] rounded-2xl border border-white/5 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
              <h2 className="font-semibold text-white">All Videos</h2>
              <span className="text-xs text-gray-500">{videos?.total || 0} total</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Video</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Stats</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(videos?.items || []).map((v) => (
                    <tr key={v.id} className="hover:bg-white/2 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-16 aspect-video rounded-lg overflow-hidden bg-white/5 shrink-0">
                            <img
                              src={v.youtube_id ? `https://img.youtube.com/vi/${v.youtube_id}/mqdefault.jpg` : v.thumbnail_url}
                              alt=""
                              className="w-full h-full object-cover"
                              onError={(e) => { e.target.style.display = 'none' }}
                            />
                          </div>
                          <div className="min-w-0">
                            <Link to={`/videos/${v.id}`} className="text-white font-medium hover:text-orange-400 transition-colors line-clamp-1">{v.title}</Link>
                            <p className="text-xs text-gray-500 mt-0.5">{v.location}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-xs bg-white/5 text-gray-400 px-2 py-1 rounded-full">{v.category}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1"><Eye size={11} /> {v.views}</span>
                          <span className="flex items-center gap-1"><Heart size={11} /> {v.like_count}</span>
                          <span className="flex items-center gap-1"><MessageCircle size={11} /> {v.comment_count}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          {v.is_published && <span className="inline-flex items-center gap-1 text-xs text-emerald-400"><Check size={10} /> Published</span>}
                          {v.is_featured && <span className="text-xs text-orange-400">⭐ Featured</span>}
                          <span className={`inline-flex items-center text-xs px-1.5 py-0.5 rounded-full w-fit ${STATUS_BADGE[v.moderation_status] || ''}`}>
                            {v.moderation_status}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button onClick={() => setModal(v)} className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm('Delete this video?')) deleteMut.mutate(v.id)
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!videos?.items?.length && (
                <div className="text-center py-12 text-gray-600">No videos yet. Add your first one!</div>
              )}
            </div>
          </div>
        )}

        {/* Pending review tab */}
        {tab === 'pending' && (
          <div className="space-y-6">
            {pendingLoading && (
              <div className="text-center py-16 text-gray-600">Loading pending items…</div>
            )}

            {!pendingLoading && (pending?.videos?.length === 0 && pending?.posts?.length === 0) && (
              <div className="bg-[#1a1a1a] rounded-2xl border border-white/5 py-16 text-center">
                <Check size={32} className="text-emerald-400 mx-auto mb-3" />
                <p className="text-white font-semibold">All clear!</p>
                <p className="text-sm text-gray-500 mt-1">No content waiting for review.</p>
              </div>
            )}

            {/* Pending Videos */}
            {(pending?.videos?.length > 0) && (
              <div className="bg-[#1a1a1a] rounded-2xl border border-white/5 overflow-hidden">
                <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
                  <Video size={15} className="text-orange-400" />
                  <h2 className="font-semibold text-white">Pending Videos</h2>
                  <span className="text-xs bg-yellow-500/15 text-yellow-400 px-2 py-0.5 rounded-full">{pending.videos.length}</span>
                </div>
                <div className="divide-y divide-white/5">
                  {pending.videos.map((v) => (
                    <div key={v.id} className="flex items-center gap-4 px-5 py-4">
                      <div className="w-20 aspect-video rounded-lg overflow-hidden bg-white/5 shrink-0">
                        <img
                          src={v.youtube_id ? `https://img.youtube.com/vi/${v.youtube_id}/mqdefault.jpg` : v.thumbnail_url}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link to={`/videos/${v.id}`} className="text-white font-medium line-clamp-1 hover:text-orange-400 transition-colors">{v.title}</Link>
                        <p className="text-xs text-gray-500 mt-0.5">by {v.author?.username} · {v.category}{v.location ? ` · ${v.location}` : ''}</p>
                        {v.description && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{v.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => rejectVideoMut.mutate(v.id)}
                          disabled={rejectVideoMut.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-medium transition-colors disabled:opacity-40"
                        >
                          <X size={12} /> Reject
                        </button>
                        <button
                          onClick={() => approveVideoMut.mutate(v.id)}
                          disabled={approveVideoMut.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition-colors disabled:opacity-40"
                        >
                          <Check size={12} /> Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Posts */}
            {(pending?.posts?.length > 0) && (
              <div className="bg-[#1a1a1a] rounded-2xl border border-white/5 overflow-hidden">
                <div className="px-5 py-4 border-b border-white/5 flex items-center gap-2">
                  <FileText size={15} className="text-orange-400" />
                  <h2 className="font-semibold text-white">Pending Posts</h2>
                  <span className="text-xs bg-yellow-500/15 text-yellow-400 px-2 py-0.5 rounded-full">{pending.posts.length}</span>
                </div>
                <div className="divide-y divide-white/5">
                  {pending.posts.map((p) => (
                    <div key={p.id} className="flex items-start gap-4 px-5 py-4">
                      {p.cover_image_url && (
                        <div className="w-20 aspect-video rounded-lg overflow-hidden bg-white/5 shrink-0">
                          <img src={p.cover_image_url} alt="" className="w-full h-full object-cover" />
                        </div>
                      )}
                      {!p.cover_image_url && (
                        <div className="w-20 aspect-video rounded-lg bg-white/5 shrink-0 flex items-center justify-center">
                          <FileText size={20} className="text-gray-600" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <Link to={`/posts/${p.id}`} className="text-white font-medium line-clamp-1 hover:text-orange-400 transition-colors">{p.title}</Link>
                        <p className="text-xs text-gray-500 mt-0.5">by {p.author?.username} · {p.category} · {p.read_time} min read</p>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">{p.content?.slice(0, 160)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => rejectPostMut.mutate(p.id)}
                          disabled={rejectPostMut.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-medium transition-colors disabled:opacity-40"
                        >
                          <X size={12} /> Reject
                        </button>
                        <button
                          onClick={() => approvePostMut.mutate(p.id)}
                          disabled={approvePostMut.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition-colors disabled:opacity-40"
                        >
                          <Check size={12} /> Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
