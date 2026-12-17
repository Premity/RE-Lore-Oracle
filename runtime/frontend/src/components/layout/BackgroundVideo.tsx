import { useEffect, useState } from 'react'

const BASE = import.meta.env.BASE_URL

/** Looping Raccoon City backdrop for the classic theme. Paused (poster only) under reduced motion. */
export default function BackgroundVideo() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  )

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <video
      id="bg-video"
      key={reduced ? 'still' : 'loop'}
      autoPlay={!reduced}
      muted
      loop
      playsInline
      preload="auto"
      poster={`${BASE}bg-poster.jpg`}
      aria-hidden="true"
    >
      {!reduced && <source src={`${BASE}bg-video.mp4`} type="video/mp4" />}
    </video>
  )
}
