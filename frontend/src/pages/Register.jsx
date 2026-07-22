import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { register } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { Compass, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Register() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '' })
  const [showPwd, setShowPwd] = useState(false)

  const mut = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      signIn(data.access_token, data.user)
      toast.success('Welcome to Wanderlust!')
      navigate('/')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Registration failed'),
  })

  function handle(e) {
    e.preventDefault()
    mut.mutate(form)
  }

  const field = (key, label, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1.5">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        placeholder={placeholder}
        required={key !== 'full_name'}
        className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
      />
    </div>
  )

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-center lg:w-1/2 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=900&h=1200&fit=crop"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d0d]/80 to-transparent" />
        <div className="relative px-12 max-w-md">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-400 rounded-lg flex items-center justify-center shadow-lg">
              <Compass size={20} className="text-white" />
            </div>
            <span className="font-bold text-xl">Wander<span className="text-orange-500">lust</span></span>
          </div>
          <h2 className="text-4xl font-extrabold text-white leading-tight mb-4">
            Join the journey.<br />Share your world.
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Create a free account and become part of a global community of travellers and riders sharing authentic stories from the road.
          </p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-20 bg-[#0d0d0d]">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-400 rounded-lg flex items-center justify-center">
              <Compass size={18} className="text-white" />
            </div>
            <span className="font-bold text-lg">Wander<span className="text-orange-500">lust</span></span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1">Create account</h1>
          <p className="text-gray-500 text-sm mb-8">Start your adventure. It's free.</p>

          <form onSubmit={handle} className="space-y-4">
            {field('full_name', 'Full name (optional)', 'text', 'Alex Rivera')}
            {field('username', 'Username', 'text', 'adventure_rider')}
            {field('email', 'Email', 'email', 'you@example.com')}
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                  className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 transition-colors"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={mut.isPending}
              className="w-full bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-white py-3 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40 hover:-translate-y-0.5 mt-2"
            >
              {mut.isPending ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/5 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{' '}
              <Link to="/login" className="text-orange-400 hover:text-orange-300 font-medium transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
