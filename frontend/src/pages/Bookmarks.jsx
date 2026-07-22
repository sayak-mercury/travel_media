import { useQuery } from '@tanstack/react-query'
import { getMyBookmarks } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { useNavigate, Link } from 'react-router-dom'
import VideoCard from '../components/VideoCard'
import { Bookmark } from 'lucide-react'

export default function Bookmarks() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: getMyBookmarks,
    enabled: !!user,
  })

  if (!user) { navigate('/login'); return null }

  const videos = data?.items || data || []

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Bookmarks</h1>
          <p className="text-sm text-gray-500 mt-1">Videos you've saved for later</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="aspect-video bg-[#1a1a1a] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-[#1a1a1a] flex items-center justify-center mx-auto mb-4">
              <Bookmark size={28} className="text-gray-600" />
            </div>
            <h3 className="text-white font-semibold mb-1">No bookmarks yet</h3>
            <p className="text-gray-500 text-sm mb-5">Save videos to watch later by clicking the bookmark icon</p>
            <Link
              to="/videos"
              className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
            >
              Browse videos
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((v) => <VideoCard key={v.id} video={v} />)}
          </div>
        )}
      </div>
    </div>
  )
}
