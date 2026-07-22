import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

const YtIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M23 7s-.3-1.9-1.2-2.7c-1.1-1.2-2.4-1.2-3-1.3C16.2 3 12 3 12 3s-4.2 0-6.8.2c-.6.1-1.9.1-3 1.3C1.3 5.1 1 7 1 7S.7 9.1.7 11.3v2c0 2.1.3 4.2.3 4.2s.3 1.9 1.2 2.7c1.1 1.2 2.6 1.1 3.3 1.2C7.2 21.5 12 21.5 12 21.5s4.2 0 6.8-.3c.6-.1 1.9-.1 3-1.3.9-.8 1.2-2.7 1.2-2.7s.3-2.1.3-4.2v-2C23.3 9.1 23 7 23 7zm-13.5 8.5v-7.3l8 3.7-8 3.6z" />
  </svg>
)
const IgIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
)
const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
)

export default function Footer() {
  return (
    <footer className="bg-[#111] border-t border-white/5 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-400 rounded-lg flex items-center justify-center">
                <Compass size={18} className="text-white" />
              </div>
              <span className="font-bold text-lg">Wander<span className="text-orange-500">lust</span></span>
            </div>
            <p className="text-sm text-gray-500 max-w-xs leading-relaxed">
              Real stories from the road. Travel vlogs, motorcycle adventures, and tips from people who actually live it.
            </p>
            <div className="flex items-center gap-3 mt-4">
              <a href="#" className="w-8 h-8 bg-white/5 hover:bg-orange-500/20 rounded-lg flex items-center justify-center text-gray-400 hover:text-orange-400 transition-colors">
                <YtIcon />
              </a>
              <a href="#" className="w-8 h-8 bg-white/5 hover:bg-orange-500/20 rounded-lg flex items-center justify-center text-gray-400 hover:text-orange-400 transition-colors">
                <IgIcon />
              </a>
              <a href="#" className="w-8 h-8 bg-white/5 hover:bg-orange-500/20 rounded-lg flex items-center justify-center text-gray-400 hover:text-orange-400 transition-colors">
                <XIcon />
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link to="/videos" className="hover:text-orange-400 transition-colors">All Videos</Link></li>
              <li><Link to="/videos?category=riding" className="hover:text-orange-400 transition-colors">Motorcycle</Link></li>
              <li><Link to="/videos?category=travel" className="hover:text-orange-400 transition-colors">Travel</Link></li>
              <li><Link to="/videos?category=adventure" className="hover:text-orange-400 transition-colors">Adventure</Link></li>
              <li><Link to="/videos?category=gear" className="hover:text-orange-400 transition-colors">Gear Reviews</Link></li>
              <li><Link to="/videos?category=tips" className="hover:text-orange-400 transition-colors">Tips & Guides</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link to="/login" className="hover:text-orange-400 transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-orange-400 transition-colors">Create Account</Link></li>
              <li><Link to="/about" className="hover:text-orange-400 transition-colors">About</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-600">© 2026 Wanderlust Vlogs. Built with passion for the open road.</p>
          <p className="text-xs text-gray-600">Made with React + FastAPI</p>
        </div>
      </div>
    </footer>
  )
}
