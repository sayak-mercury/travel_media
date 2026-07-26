import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createPost, updatePost, getPost, uploadCover, uploadPostImage } from '../api/posts'
import { useAuth } from '../context/AuthContext'
import { ImagePlus, Eye, EyeOff, Loader, Globe, Users, UserCheck, X, GripVertical } from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIES = ['travel', 'riding', 'adventure', 'gear', 'tips']

export default function CreatePost() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const { user } = useAuth()
  const qc = useQueryClient()

  const [form, setForm] = useState({
    title: '',
    content: '',
    cover_image_url: '',
    category: 'travel',
    tags: '',
    location: '',
    is_published: true,
    visibility: 'public',
  })
  const [preview, setPreview] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [galleryImages, setGalleryImages] = useState([]) // [{url, id}]
  const [galleryUploading, setGalleryUploading] = useState(false)

  const { data: existing } = useQuery({
    queryKey: ['post', id],
    queryFn: () => getPost(id),
    enabled: isEdit,
  })

  useEffect(() => {
    if (existing) {
      setForm({
        title: existing.title,
        content: existing.content,
        cover_image_url: existing.cover_image_url || '',
        category: existing.category,
        tags: existing.tags || '',
        location: existing.location || '',
        is_published: existing.is_published,
        visibility: existing.visibility || 'public',
      })
      if (existing.images?.length) {
        setGalleryImages(existing.images.map((img) => ({ url: img.url, id: img.id })))
      }
    }
  }, [existing])

  const saveMut = useMutation({
    mutationFn: (data) => isEdit ? updatePost(id, data) : createPost(data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      if (isEdit) qc.invalidateQueries({ queryKey: ['post', id] })
      if (isEdit) {
        toast.success('Post updated!')
      } else if (user?.is_admin) {
        toast.success('Post published!')
      } else {
        toast.success('Post submitted for review — it will go live once approved.')
      }
      navigate(`/posts/${data.id}`)
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to save post'),
  })

  function handle(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Title and content are required')
      return
    }
    saveMut.mutate({ ...form, is_published: true, image_urls: galleryImages.map((i) => i.url) })
  }

  function saveDraft() {
    if (!form.title.trim()) { toast.error('Add a title first'); return }
    saveMut.mutate({ ...form, is_published: false, image_urls: galleryImages.map((i) => i.url) })
  }

  async function handleGalleryUpload(e) {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setGalleryUploading(true)
    try {
      const results = await Promise.all(files.map((f) => uploadPostImage(f)))
      setGalleryImages((prev) => [
        ...prev,
        ...results.map((r, i) => ({ url: r.url, id: `new-${Date.now()}-${i}` })),
      ])
    } catch {
      toast.error('One or more images failed to upload')
    } finally {
      setGalleryUploading(false)
      e.target.value = ''
    }
  }

  function removeGalleryImage(id) {
    setGalleryImages((prev) => prev.filter((img) => img.id !== id))
  }

  function moveGalleryImage(index, dir) {
    setGalleryImages((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  async function handleCoverUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadCover(file)
      setForm((f) => ({ ...f, cover_image_url: url }))
      toast.success('Cover image uploaded')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  if (!user) {
    navigate('/login')
    return null
  }

  const wordCount = form.content.trim().split(/\s+/).filter(Boolean).length
  const readTime = Math.max(1, Math.round(wordCount / 200))

  return (
    <div className="min-h-screen pt-20 bg-[#0d0d0d]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">{isEdit ? 'Edit Post' : 'Write a Post'}</h1>
            <p className="text-sm text-gray-500 mt-1">{wordCount} words · {readTime} min read</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreview(!preview)}
              className="flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm transition-colors"
            >
              {preview ? <EyeOff size={15} /> : <Eye size={15} />}
              {preview ? 'Edit' : 'Preview'}
            </button>
            <button
              type="button"
              onClick={saveDraft}
              disabled={saveMut.isPending}
              className="px-4 py-2 bg-[#1a1a1a] border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm transition-colors disabled:opacity-40"
            >
              Save draft
            </button>
            <button
              onClick={handle}
              disabled={saveMut.isPending}
              className="flex items-center gap-2 px-5 py-2 bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              {saveMut.isPending && <Loader size={14} className="animate-spin" />}
              {isEdit ? 'Update' : 'Publish'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main editor */}
          <div className="lg:col-span-2 space-y-4">
            {/* Cover image */}
            <div className="relative group">
              {form.cover_image_url ? (
                <div className="relative aspect-video rounded-2xl overflow-hidden">
                  <img src={form.cover_image_url} alt="Cover" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <label className="cursor-pointer bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl text-sm flex items-center gap-2 transition-colors">
                      <ImagePlus size={15} /> Change cover
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleCoverUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center aspect-video bg-[#1a1a1a] border-2 border-dashed border-white/10 hover:border-orange-500/30 rounded-2xl cursor-pointer transition-colors group">
                  {uploading ? (
                    <Loader size={24} className="text-orange-400 animate-spin" />
                  ) : (
                    <>
                      <ImagePlus size={28} className="text-gray-500 group-hover:text-orange-400 transition-colors mb-2" />
                      <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">Add a cover image</span>
                      <span className="text-xs text-gray-600 mt-1">JPG, PNG, WebP</span>
                    </>
                  )}
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleCoverUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Title */}
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Post title..."
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold text-white placeholder-gray-600 border-0 border-b border-white/10 pb-3 focus:outline-none focus:border-orange-500 transition-colors"
            />

            {/* Content */}
            {preview ? (
              <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 min-h-96">
                {form.content ? (
                  <div className="space-y-4">
                    {form.content.split(/\n\n+/).map((para, i) => {
                      if (para.startsWith('# ')) return <h1 key={i} className="text-3xl font-extrabold text-white">{para.slice(2)}</h1>
                      if (para.startsWith('## ')) return <h2 key={i} className="text-2xl font-bold text-white">{para.slice(3)}</h2>
                      if (para.startsWith('### ')) return <h3 key={i} className="text-xl font-bold text-white">{para.slice(4)}</h3>
                      return <p key={i} className="text-gray-300 leading-relaxed whitespace-pre-wrap">{para}</p>
                    })}
                  </div>
                ) : (
                  <p className="text-gray-600 italic">Nothing to preview yet…</p>
                )}
              </div>
            ) : (
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder={`Tell your story...\n\nYou can use:\n# Heading 1\n## Heading 2\n### Heading 3\n\nJust write in plain paragraphs — press Enter twice to start a new paragraph.`}
                rows={22}
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-2xl px-5 py-4 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors resize-none leading-relaxed font-mono"
              />
            )}
          </div>

          {/* Sidebar: post settings */}
          <div className="space-y-4">
            <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5 space-y-4">
              <h3 className="font-semibold text-white text-sm">Post Settings</h3>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Ladakh, India"
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Tags <span className="text-gray-600">(comma separated)</span></label>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="ladakh, himalaya, riding"
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-2">Visibility</label>
                <div className="grid grid-cols-3 gap-1 bg-[#0d0d0d] rounded-xl p-1 border border-white/10">
                  {[
                    { value: 'public', label: 'Public', Icon: Globe },
                    { value: 'community', label: 'Community', Icon: Users },
                    { value: 'close_friends', label: 'Friends', Icon: UserCheck },
                  ].map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm({ ...form, visibility: value })}
                      className={`flex flex-col items-center gap-1 py-2 rounded-lg text-xs font-medium transition-all ${
                        form.visibility === value
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-t border-white/5">
                <div>
                  <p className="text-sm text-white">Published</p>
                  <p className="text-xs text-gray-500">Visible to everyone</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_published: !form.is_published })}
                  className={`relative w-10 h-5 rounded-full transition-colors ${form.is_published ? 'bg-orange-500' : 'bg-white/10'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${form.is_published ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            </div>

            {/* Cover URL input fallback */}
            <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5">
              <label className="block text-xs text-gray-400 mb-1.5">Cover image URL <span className="text-gray-600">(or upload above)</span></label>
              <input
                value={form.cover_image_url}
                onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                placeholder="https://..."
                className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            {/* Photo gallery */}
            <div className="bg-[#1a1a1a] rounded-2xl p-5 border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white text-sm">Photo Gallery</h3>
                {galleryImages.length > 0 && (
                  <span className="text-xs text-gray-500">{galleryImages.length} photo{galleryImages.length !== 1 ? 's' : ''}</span>
                )}
              </div>

              {galleryImages.length > 0 && (
                <div className="space-y-2">
                  {galleryImages.map((img, i) => (
                    <div key={img.id} className="flex items-center gap-2 group">
                      <img src={img.url} alt="" className="w-14 h-10 object-cover rounded-lg shrink-0 border border-white/10" />
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveGalleryImage(i, -1)}
                          disabled={i === 0}
                          className="text-gray-600 hover:text-white disabled:opacity-20 transition-colors text-xs leading-none"
                        >▲</button>
                        <button
                          type="button"
                          onClick={() => moveGalleryImage(i, 1)}
                          disabled={i === galleryImages.length - 1}
                          className="text-gray-600 hover:text-white disabled:opacity-20 transition-colors text-xs leading-none"
                        >▼</button>
                      </div>
                      <span className="flex-1 text-xs text-gray-600 truncate">{img.url.split('/').pop()}</span>
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(img.id)}
                        className="text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-dashed text-sm transition-colors cursor-pointer ${galleryUploading ? 'border-white/10 text-gray-600' : 'border-white/10 hover:border-orange-500/40 text-gray-400 hover:text-orange-400'}`}>
                {galleryUploading
                  ? <><Loader size={14} className="animate-spin" /> Uploading…</>
                  : <><ImagePlus size={14} /> Add photos</>}
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
                  onChange={handleGalleryUpload}
                  disabled={galleryUploading}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-gray-600">JPG, PNG, WebP, HEIC · shown as a gallery on the post</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
