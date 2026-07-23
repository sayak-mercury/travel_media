import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createVideo, uploadThumbnail } from '../api/videos'
import { useAuth } from '../context/AuthContext'
import { PlayCircle, ImagePlus, Loader, Globe, Users, UserCheck } from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIES = ['travel', 'riding', 'adventure', 'gear', 'tips']

function extractYouTubeId(url) {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/)
  return match ? match[1] : url.length === 11 ? url : null
}

export default function CreateVideo() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const qc = useQueryClient()

  const [form, setForm] = useState({
    youtube_url: '',
    title: '',
    description: '',
    category: 'travel',
    tags: '',
    location: '',
    duration: '',
    thumbnail_url: '',
    is_published: true,
    is_featured: false,
    visibility: 'public',
  })
  const [uploading, setUploading] = useState(false)

  const youtubeId = extractYouTubeId(form.youtube_url)
  const autoThumb = youtubeId ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg` : null

  const mut = useMutation({
    mutationFn: (data) => createVideo(data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['videos'] })
      if (user?.is_admin) {
        toast.success('Video added and published!')
      } else {
        toast.success('Video submitted for review — it will go live once approved.')
      }
      navigate(`/videos/${data.id}`)
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add video'),
  })

  function handle(e) {
    e.preventDefault()
    if (!youtubeId) { toast.error('Enter a valid YouTube URL or ID'); return }
    if (!form.title.trim()) { toast.error('Title is required'); return }
    mut.mutate({
      youtube_id: youtubeId,
      video_url: `https://www.youtube.com/watch?v=${youtubeId}`,
      title: form.title,
      description: form.description,
      category: form.category,
      tags: form.tags,
      location: form.location,
      duration: form.duration,
      thumbnail_url: form.thumbnail_url || autoThumb || '',
      is_published: form.is_published,
      is_featured: user?.is_admin ? form.is_featured : false,
      visibility: form.visibility,
    })
  }

  async function handleThumbUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadThumbnail(file)
      setForm((f) => ({ ...f, thumbnail_url: url }))
      toast.success('Thumbnail uploaded')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  if (!user) { navigate('/login'); return null }

  const thumbSrc = form.thumbnail_url || autoThumb

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-1">Add a Video</h1>
          <p className="text-gray-500 text-sm">Share a YouTube video with the community</p>
        </div>

        <form onSubmit={handle} className="space-y-5">

          {/* YouTube URL */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">YouTube URL or Video ID *</label>
            <div className="relative">
              <PlayCircle size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-red-400" />
              <input
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                placeholder="https://youtube.com/watch?v=... or video ID"
                required
                className="w-full pl-9 pr-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
            {youtubeId && (
              <p className="text-xs text-emerald-400 mt-1.5">✓ Valid ID: {youtubeId}</p>
            )}
          </div>

          {/* Thumbnail preview */}
          {thumbSrc && (
            <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10">
              <img src={thumbSrc} alt="Thumbnail" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none' }} />
              {form.thumbnail_url && (
                <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">Custom thumbnail</span>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Title *</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Trans-Himalayan Highway: Ladakh to Manali"
              required
              className="w-full px-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What's this video about?"
              rows={4}
              className="w-full px-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors resize-none"
            />
          </div>

          {/* Category + Location row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Ladakh, India"
                className="w-full px-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
          </div>

          {/* Tags + Duration row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Tags <span className="text-gray-600">(comma separated)</span></label>
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="ladakh, himalaya, riding"
                className="w-full px-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Duration <span className="text-gray-600">(e.g. 22:14)</span></label>
              <input
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="22:14"
                className="w-full px-4 py-3 bg-[#1a1a1a] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
          </div>

          {/* Custom thumbnail upload */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Custom thumbnail <span className="text-gray-600">(optional — uses YouTube thumbnail by default)</span></label>
            <label className="flex items-center gap-3 px-4 py-3 bg-[#1a1a1a] border border-dashed border-white/10 hover:border-orange-500/30 rounded-xl cursor-pointer transition-colors group">
              {uploading ? <Loader size={15} className="text-orange-400 animate-spin" /> : <ImagePlus size={15} className="text-gray-400 group-hover:text-orange-400 transition-colors" />}
              <span className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                {form.thumbnail_url ? 'Change thumbnail' : 'Upload custom thumbnail'}
              </span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleThumbUpload} className="hidden" />
            </label>
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">Visibility</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'public', label: 'Public', desc: 'Everyone', Icon: Globe },
                { value: 'community', label: 'Community', desc: 'Members only', Icon: Users },
                { value: 'close_friends', label: 'Friends', desc: 'Close friends', Icon: UserCheck },
              ].map(({ value, label, desc, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, visibility: value })}
                  className={`flex flex-col items-center gap-1.5 py-3 rounded-xl text-xs font-medium transition-all border ${
                    form.visibility === value
                      ? 'bg-orange-500/15 border-orange-500/50 text-orange-400'
                      : 'bg-[#1a1a1a] border-white/10 text-gray-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                  <span className={`text-[10px] ${form.visibility === value ? 'text-orange-300/70' : 'text-gray-600'}`}>{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Admin: featured toggle */}
          {user.is_admin && (
            <div className="flex items-center justify-between bg-[#1a1a1a] rounded-xl px-4 py-3 border border-white/5">
              <div>
                <p className="text-sm text-white">Featured</p>
                <p className="text-xs text-gray-500">Show on homepage featured section</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, is_featured: !form.is_featured })}
                className={`relative w-10 h-5 rounded-full transition-colors ${form.is_featured ? 'bg-orange-500' : 'bg-white/10'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.is_featured ? 'translate-x-5' : ''}`} />
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={mut.isPending || !youtubeId}
            className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-white py-3 rounded-xl font-semibold transition-all shadow-lg shadow-orange-500/20 hover:-translate-y-0.5"
          >
            {mut.isPending && <Loader size={16} className="animate-spin" />}
            Add Video
          </button>
        </form>
      </div>
    </div>
  )
}
