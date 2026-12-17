import type { StageEvent } from '../../types'

/** Basic per-stage trace. Restyled as the terminal boot log in Phase 2. */
export default function PipelineTrace({ stages }: { stages: StageEvent[] }) {
  if (stages.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5 font-mono text-[11px]" aria-label="Pipeline progress">
      {stages.map((s) => (
        <li
          key={s.stage}
          title={s.detail}
          className={`px-2 py-0.5 rounded bg-re-surface-2 ${
            s.status === 'done' ? 'text-green-400' : 'text-amber-400'
          }`}
        >
          {s.status === 'done' ? '✓' : '●'} {s.stage}
          {s.ms != null && s.status === 'done' ? ` ${s.ms}ms` : ''}
        </li>
      ))}
    </ul>
  )
}
