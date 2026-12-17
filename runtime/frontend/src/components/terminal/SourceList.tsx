import { useState } from 'react'
import type { Source } from '../../types'

/** Compact citation line that expands into a table with snippets and scores. */
export default function SourceList({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(false)
  if (sources.length === 0) return null

  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-term-amber">SOURCES:</span>
        {sources.map((s, i) => (
          <span key={`${s.entity_id}-${i}`} className="text-term-dim">
            <a
              href={s.source_url || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="text-term-green hover:text-term-bright underline-offset-2 hover:underline term-focus"
            >
              {s.title}
            </a>
            {s.section && <span> §{s.section.toLowerCase()}</span>}
            {s.score != null && <span className="tabular-nums"> ({s.score.toFixed(2)})</span>}
            {i < sources.length - 1 && <span className="text-term-muted" aria-hidden="true"> ·</span>}
          </span>
        ))}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="text-term-amber hover:text-term-bright term-focus"
        >
          [{open ? '−' : '+'}] {open ? 'collapse' : 'expand'}
        </button>
      </div>
      {open && (
        <ul className="mt-2 border border-term-line divide-y divide-term-line">
          {sources.map((s, i) => (
            <li key={`${s.entity_id}-${i}`} className="p-2 term-line-in">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-term-bright">
                  {String(i + 1).padStart(2, '0')} · {s.title}
                  {s.section && <span className="text-term-dim"> / {s.section}</span>}
                </span>
                {s.score != null && <span className="text-term-amber tabular-nums">score {s.score.toFixed(2)}</span>}
              </div>
              {s.snippet && <p className="mt-1 text-term-dim leading-relaxed">“{s.snippet}”</p>}
              <p className="mt-1 text-term-muted truncate">{s.entity_id}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
