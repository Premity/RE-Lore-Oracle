import { useCallback, useEffect, useRef, useState } from 'react'
import type { ImageResult } from '../../types'

/** Stable archive-style frame number derived from the image id. */
function frameId(img: ImageResult) {
  let h = 0
  for (const ch of img.image_id) h = (h * 31 + ch.charCodeAt(0)) % 10000
  return `IMG_${String(h).padStart(4, '0')}`
}

/** Retrieved images as archive frames; click to open a full-screen viewer. */
export default function ImageFrames({ images }: { images: ImageResult[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
  }, [open])

  const step = useCallback(
    (dir: number) => setOpen((o) => (o === null ? o : (o + dir + images.length) % images.length)),
    [images.length],
  )

  if (images.length === 0) return null
  const current = open !== null ? images[open] : null

  return (
    <div>
      <p className="text-xs text-term-amber mb-2">VISUAL RECORDS · {images.length}</p>
      <ul className="flex flex-wrap gap-2.5">
        {images.map((img, i) => (
          <li key={img.image_id}>
            <button
              onClick={() => setOpen(i)}
              className="group block w-32 border border-term-line bg-term-panel text-left hover:border-term-green term-focus"
              aria-label={`Open image: ${img.caption}`}
            >
              <div className="h-44 overflow-hidden bg-black">
                <img
                  src={img.path}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover object-top opacity-80 grayscale-[35%] sepia-[20%] group-hover:opacity-100 group-hover:grayscale-0 group-hover:sepia-0 transition"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')}
                />
              </div>
              <p className="px-1.5 py-1 text-[10px] text-term-dim truncate">
                {frameId(img)} · {img.caption}
              </p>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialogRef.current && setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
        className="bg-transparent p-0 max-w-[92vw] max-h-[92vh] backdrop:bg-black/85"
        aria-label="Image viewer"
      >
        {current && open !== null && (
          <figure className="border border-term-green bg-term-bg font-term text-term-green">
            <img src={current.path} alt={current.caption} className="block max-w-[90vw] max-h-[78vh] object-contain mx-auto" />
            <figcaption className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs border-t border-term-line">
              <span>
                <span className="text-term-amber">{frameId(current)}</span> · {current.caption}
              </span>
              <span className="flex gap-3">
                {images.length > 1 && (
                  <>
                    <button onClick={() => step(-1)} className="hover:text-term-bright term-focus">[ ← PREV ]</button>
                    <button onClick={() => step(1)} className="hover:text-term-bright term-focus">[ NEXT → ]</button>
                  </>
                )}
                <button onClick={() => setOpen(null)} className="text-term-red hover:text-term-bright term-focus">[ CLOSE ]</button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </div>
  )
}
