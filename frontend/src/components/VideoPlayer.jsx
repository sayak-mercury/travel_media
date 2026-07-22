export default function VideoPlayer({ youtubeId, videoUrl, title }) {
  if (youtubeId) {
    return (
      <div className="relative aspect-video w-full bg-black rounded-2xl overflow-hidden shadow-2xl shadow-black/60">
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    )
  }

  if (videoUrl) {
    return (
      <div className="relative aspect-video w-full bg-black rounded-2xl overflow-hidden shadow-2xl shadow-black/60">
        <video
          src={videoUrl}
          controls
          className="absolute inset-0 w-full h-full"
          title={title}
        />
      </div>
    )
  }

  return (
    <div className="aspect-video w-full bg-[#1a1a1a] rounded-2xl flex items-center justify-center border border-white/5">
      <p className="text-gray-500 text-sm">No video available</p>
    </div>
  )
}
