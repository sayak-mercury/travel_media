import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateMe, changePassword, uploadAvatar } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { User, Lock, Camera, Loader, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [tab, setTab] = useState('profile')

  const [profile, setProfile] = useState({ full_name: '', bio: '', avatar_url: '' })
  const [pwd, setPwd] = useState({ current_password: '', new_password: '', confirm: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (user) setProfile({ full_name: user.full_name || '', bio: user.bio || '', avatar_url: user.avatar_url || '' })
  }, [user])

  const profileMut = useMutation({
    mutationFn: (data) => updateMe(data),
    onSuccess: (updated) => {
      const token = localStorage.getItem('token')
      signIn(token, updated)
      toast.success('Profile updated!')
    },
    onError: () => toast.error('Update failed'),
  })

  const pwdMut = useMutation({
    mutationFn: (data) => changePassword(data),
    onSuccess: () => {
      toast.success('Password changed!')
      setPwd({ current_password: '', new_password: '', confirm: '' })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to change password'),
  })

  async function handleAvatarUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const updated = await uploadAvatar(file)
      const token = localStorage.getItem('token')
      signIn(token, updated)
      setProfile((p) => ({ ...p, avatar_url: updated.avatar_url }))
      toast.success('Avatar updated!')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function handleProfileSave(e) {
    e.preventDefault()
    profileMut.mutate({ full_name: profile.full_name, bio: profile.bio })
  }

  function handlePwdSave(e) {
    e.preventDefault()
    if (pwd.new_password !== pwd.confirm) { toast.error('Passwords do not match'); return }
    if (pwd.new_password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    pwdMut.mutate({ current_password: pwd.current_password, new_password: pwd.new_password })
  }

  if (!user) { navigate('/login'); return null }

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="text-2xl font-bold text-white mb-8">Settings</h1>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-[#1a1a1a] rounded-xl p-1 border border-white/5 w-fit">
          {[['profile', 'Profile', User], ['security', 'Security', Lock]].map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === key ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <div className="space-y-6">
            {/* Avatar */}
            <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5">
              <h2 className="font-semibold text-white mb-5">Profile Picture</h2>
              <div className="flex items-center gap-5">
                <div className="relative w-20 h-20 rounded-full overflow-hidden bg-orange-500/20 border-2 border-orange-500/30 shrink-0">
                  {profile.avatar_url
                    ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-orange-400 text-2xl font-bold">
                        {user.username[0].toUpperCase()}
                      </div>}
                  {uploading && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <Loader size={18} className="text-white animate-spin" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="flex items-center gap-2 cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors">
                    <Camera size={15} /> Upload new photo
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                  <p className="text-xs text-gray-500 mt-1.5">JPG, PNG, WebP · max 5MB</p>
                </div>
              </div>
            </div>

            {/* Profile form */}
            <form onSubmit={handleProfileSave} className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 space-y-4">
              <h2 className="font-semibold text-white mb-1">Personal Info</h2>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Full name</label>
                <input
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  placeholder="Alex Rivera"
                  className="w-full px-4 py-3 bg-[#0d0d0d] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Username</label>
                <input
                  value={user.username}
                  disabled
                  className="w-full px-4 py-3 bg-[#0d0d0d] border border-white/5 rounded-xl text-sm text-gray-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Bio</label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  placeholder="Tell the world about yourself..."
                  rows={3}
                  className="w-full px-4 py-3 bg-[#0d0d0d] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors resize-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={profileMut.isPending}
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
                >
                  {profileMut.isPending && <Loader size={14} className="animate-spin" />}
                  Save changes
                </button>
              </div>
            </form>
          </div>
        )}

        {tab === 'security' && (
          <form onSubmit={handlePwdSave} className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 space-y-4">
            <h2 className="font-semibold text-white mb-1">Change Password</h2>

            {[
              ['current_password', 'Current password', 'Enter your current password'],
              ['new_password', 'New password', 'At least 6 characters'],
              ['confirm', 'Confirm new password', 'Repeat the new password'],
            ].map(([key, label, placeholder]) => (
              <div key={key}>
                <label className="block text-xs text-gray-400 mb-1.5">{label}</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={pwd[key]}
                    onChange={(e) => setPwd({ ...pwd, [key]: e.target.value })}
                    placeholder={placeholder}
                    required
                    className="w-full px-4 py-3 pr-10 bg-[#0d0d0d] border border-white/10 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                  />
                  {key === 'current_password' && (
                    <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                      {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={pwdMut.isPending}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
              >
                {pwdMut.isPending && <Loader size={14} className="animate-spin" />}
                Update password
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
