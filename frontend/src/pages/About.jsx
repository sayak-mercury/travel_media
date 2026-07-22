import { Link } from 'react-router-dom'
import { MapPin, Award, Users, Globe } from 'lucide-react'

const TEAM = [
  {
    name: 'Alex Rivera',
    role: 'Founder & Moto Adventurer',
    avatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=200&h=200&fit=crop',
    bio: '200k miles across 40 countries. Former engineer turned full-time road nomad.',
    location: 'Currently: Patagonia, Argentina',
  },
  {
    name: 'Sam Chen',
    role: 'Motorcycle Specialist',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop',
    bio: 'KTM ADV rider. Rode solo from Ushuaia to Prudhoe Bay. Mechanical wizard.',
    location: 'Currently: Alaska, USA',
  },
  {
    name: 'Zoe Nakamura',
    role: 'Travel & Culture Writer',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop',
    bio: '50 countries, 0 regrets. Budget travel expert and honest storyteller.',
    location: 'Currently: Tokyo, Japan',
  },
]

const VALUES = [
  { icon: '🎯', title: 'Authentic Stories', desc: 'No sponsored fluff. Real roads, real struggles, real rewards.' },
  { icon: '🤝', title: 'Community First', desc: 'We believe the best travel advice comes from people who\'ve actually been there.' },
  { icon: '🌍', title: 'Accessible Adventure', desc: 'Adventure isn\'t a budget — it\'s a mindset. We share stories for every level.' },
  { icon: '📹', title: 'Quality Content', desc: 'Respect for our audience means careful storytelling, not clickbait.' },
]

export default function About() {
  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative overflow-hidden py-24">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1600&h=600&fit=crop" alt="" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0d0d]/50 to-[#0d0d0d]" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-medium px-4 py-1.5 rounded-full mb-6">
            <Globe size={12} /> Our Story
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight mb-6">
            Built by riders.<br />Made for explorers.
          </h1>
          <p className="text-gray-300 text-lg leading-relaxed max-w-2xl mx-auto">
            Wanderlust started as a personal blog in 2019 when three friends realized there was no good place for honest, unsponsored travel and motorcycle adventure content. Four years later, we've grown into a community of thousands of global explorers.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Users, val: '12K+', label: 'Community Members' },
            { icon: Globe, val: '40+', label: 'Countries Covered' },
            { icon: Award, val: '200+', label: 'Videos Published' },
            { icon: MapPin, val: '500K+', label: 'Monthly Views' },
          ].map((s) => (
            <div key={s.label} className="bg-[#1a1a1a] rounded-2xl p-6 text-center border border-white/5">
              <s.icon size={22} className="text-orange-400 mx-auto mb-3" />
              <p className="text-2xl font-extrabold text-white">{s.val}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-bold text-white mb-2 text-center">What we stand for</h2>
        <p className="text-gray-500 text-sm text-center mb-8">The principles behind every video we publish.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {VALUES.map((v) => (
            <div key={v.title} className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 flex gap-4">
              <div className="text-3xl shrink-0">{v.icon}</div>
              <div>
                <h3 className="font-semibold text-white mb-1">{v.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{v.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-bold text-white mb-2 text-center">Meet the crew</h2>
        <p className="text-gray-500 text-sm text-center mb-8">The people living these stories.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM.map((m) => (
            <div key={m.name} className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 text-center hover:border-orange-500/20 transition-colors">
              <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2 border-orange-500/30">
                <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
              </div>
              <h3 className="font-semibold text-white">{m.name}</h3>
              <p className="text-xs text-orange-400 font-medium mt-0.5 mb-3">{m.role}</p>
              <p className="text-sm text-gray-400 leading-relaxed mb-3">{m.bio}</p>
              <div className="flex items-center justify-center gap-1 text-xs text-gray-600">
                <MapPin size={10} /> {m.location}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-gradient-to-br from-orange-600 to-amber-500 rounded-3xl p-10 text-center shadow-2xl shadow-orange-500/20">
          <h2 className="text-3xl font-extrabold text-white mb-3">Ready to share your adventure?</h2>
          <p className="text-orange-100 mb-6 max-w-md mx-auto text-sm">Create a free account and upload your first vlog. The road is waiting.</p>
          <div className="flex gap-3 justify-center">
            <Link to="/register" className="bg-white text-orange-600 hover:bg-orange-50 px-6 py-3 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5 shadow-lg">
              Get Started Free
            </Link>
            <Link to="/videos" className="bg-white/20 hover:bg-white/30 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5">
              Browse Videos
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
