import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Menu, X, Compass, User, LogOut, LayoutDashboard, Search, Bell, PenLine, Video, Bookmark, Settings, Users, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getUnreadCount } from '../api/notifications'
import { getFriendRequests } from '../api/friends'

// Links where a query param determines "active" state
const NAV_LINKS = [
  { to: '/', label: 'Home', exact: true },
  { to: '/videos', label: 'Videos' },
  { to: '/posts', label: 'Posts' },
  { to: '/community', label: 'Community' },
  { to: '/videos?category=riding', label: 'Riding' },
  { to: '/about', label: 'About' },
]

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [writeOpen, setWriteOpen] = useState(false)
  const menuRef = useRef(null)
  const writeRef = useRef(null)

  const { data: unreadData } = useQuery({
    queryKey: ['unreadCount'],
    queryFn: getUnreadCount,
    enabled: !!user,
    refetchInterval: 30000,
  })
  const unreadCount = unreadData?.count || 0

  const { data: pendingRequests = [] } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: getFriendRequests,
    enabled: !!user,
    refetchInterval: 60000,
  })
  const pendingCount = pendingRequests.length

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  useEffect(() => {
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
      if (writeRef.current && !writeRef.current.contains(e.target)) setWriteOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  function handleSearch(e) {
    e.preventDefault()
    if (search.trim()) {
      navigate(`/videos?search=${encodeURIComponent(search.trim())}`)
      setSearch('')
      setOpen(false)
    }
  }

  return (
    <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#0d0d0d]/95 backdrop-blur border-b border-white/5 shadow-lg shadow-black/40' : 'bg-gradient-to-b from-black/60 to-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center h-16 gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0 mr-6">
          <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-400 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Compass size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">
            Wander<span className="text-orange-500">lust</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1 flex-1">
          {NAV_LINKS.map((l) => {
            const [linkPath, linkQuery] = l.to.split('?')
            const linkParams = linkQuery ? new URLSearchParams(linkQuery) : null
            const currentParams = new URLSearchParams(location.search)

            let active
            if (linkParams) {
              // Query-param link (e.g. /videos?category=riding): match path AND every param
              active = location.pathname === linkPath &&
                [...linkParams].every(([k, v]) => currentParams.get(k) === v)
            } else if (l.exact) {
              active = location.pathname === linkPath && !location.search
            } else {
              // Plain path link: active only when NOT overridden by a query-param link
              const overriddenByOtherLink = NAV_LINKS.some((other) => {
                if (!other.to.includes('?')) return false
                const [op, oq] = other.to.split('?')
                if (op !== linkPath) return false
                const op2 = new URLSearchParams(oq)
                return [...op2].every(([k, v]) => currentParams.get(k) === v)
              })
              active = location.pathname === linkPath && !overriddenByOtherLink
            }

            return (
              <NavLink
                key={l.to}
                to={l.to}
                className={() =>
                  `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${active ? 'text-orange-400 bg-orange-500/10' : 'text-gray-300 hover:text-white hover:bg-white/5'}`
                }
              >
                {l.label}
              </NavLink>
            )
          })}
        </div>

        {/* Search (desktop) */}
        <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 ml-auto">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vlogs..."
              className="pl-8 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 w-40 focus:w-56 transition-all"
            />
          </div>
        </form>

        {/* Desktop right: Write + Bell + User */}
        <div className="hidden md:flex items-center gap-2 ml-3">
          {user ? (
            <>
              {/* Write dropdown */}
              <div className="relative" ref={writeRef}>
                <button
                  onClick={() => setWriteOpen(!writeOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-400 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-orange-500/20"
                >
                  <PenLine size={14} /> Write
                </button>
                {writeOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                    <Link to="/posts/new" onClick={() => setWriteOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                      <PenLine size={14} className="text-orange-400" /> Write a post
                    </Link>
                    <Link to="/videos/new" onClick={() => setWriteOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                      <Video size={14} className="text-blue-400" /> Add a video
                    </Link>
                  </div>
                )}
              </div>

              {/* Friend requests badge */}
              <Link to="/friends" className="relative p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <Users size={18} />
                {pendingCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </Link>

              {/* Notifications bell */}
              <Link to="/notifications" className="relative p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* User menu */}
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
                  <div className="w-7 h-7 rounded-full overflow-hidden bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                    {user.avatar_url
                      ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                      : <span className="text-orange-400 text-xs font-bold">{user.username[0].toUpperCase()}</span>}
                  </div>
                  <span className="text-sm text-gray-300">{user.username}</span>
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5">
                      <p className="text-sm font-semibold text-white truncate">{user.full_name || user.username}</p>
                      <p className="text-xs text-gray-500 truncate">@{user.username}</p>
                    </div>
                    <Link to={`/profile/${user.username}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                      <User size={14} /> Profile
                    </Link>
                    <Link to="/bookmarks" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                      <Bookmark size={14} /> Bookmarks
                    </Link>
                    <Link to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                      <Settings size={14} /> Settings
                    </Link>
                    {user.is_admin && (
                      <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                        <LayoutDashboard size={14} /> Dashboard
                      </Link>
                    )}
                    <div className="border-t border-white/5">
                      <button onClick={() => { signOut(); setMenuOpen(false); navigate('/') }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-gray-300 hover:bg-red-500/10 hover:text-red-400 transition-colors">
                        <LogOut size={14} /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-1.5 text-sm text-gray-300 hover:text-white transition-colors">Sign in</Link>
              <Link to="/register" className="px-4 py-1.5 text-sm bg-orange-500 hover:bg-orange-400 text-white rounded-lg font-medium transition-colors shadow-lg shadow-orange-500/20">Join</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button onClick={() => setOpen(!open)} className="md:hidden ml-auto text-gray-300 hover:text-white">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-[#0d0d0d]/98 border-t border-white/5 px-4 py-4 space-y-1">
          <form onSubmit={handleSearch} className="flex gap-2 mb-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vlogs..."
              className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500"
            />
            <button type="submit" className="px-3 py-2 bg-orange-500 rounded-lg">
              <Search size={14} />
            </button>
          </form>
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
              className="block px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
              {l.label}
            </Link>
          ))}
          <div className="border-t border-white/5 pt-3 mt-3">
            {user ? (
              <>
                <Link to={`/profile/${user.username}`} onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <User size={14} /> Profile
                </Link>
                <Link to="/posts/new" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <PenLine size={14} /> Write a post
                </Link>
                <Link to="/videos/new" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <Video size={14} /> Add a video
                </Link>
                <Link to="/community" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <Users size={14} /> Community
                </Link>
                <Link to="/friends" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <UserPlus size={14} /> Friends {pendingCount > 0 && <span className="ml-auto bg-emerald-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pendingCount}</span>}
                </Link>
                <Link to="/notifications" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <Bell size={14} /> Notifications {unreadCount > 0 && <span className="ml-auto bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
                </Link>
                <Link to="/bookmarks" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <Bookmark size={14} /> Bookmarks
                </Link>
                <Link to="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                  <Settings size={14} /> Settings
                </Link>
                {user.is_admin && (
                  <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded-md">
                    <LayoutDashboard size={14} /> Dashboard
                  </Link>
                )}
                <button onClick={() => { signOut(); setOpen(false); navigate('/') }} className="flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-md w-full">
                  <LogOut size={14} /> Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center px-4 py-2 text-sm text-gray-300 border border-white/10 rounded-lg hover:bg-white/5">Sign in</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 text-center px-4 py-2 text-sm bg-orange-500 text-white rounded-lg font-medium">Join</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
