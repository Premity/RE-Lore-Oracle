import type { PipelineStageName, StageEvent } from '../../types'

const LABELS: Record<PipelineStageName, string> = {
  classify_query: 'classify_query',
  graph_retrieval: 'graph_retrieval',
  vector_retrieval: 'vector_retrieval',
  rerank: 'rerank',
  image_retrieval: 'image_retrieval',
  assemble_evidence: 'assemble_evidence',
  generate_answer: 'generate_answer',
}

const PARALLEL = new Set<PipelineStageName>(['graph_retrieval', 'vector_retrieval'])
const NAME_WIDTH = 20

function dotted(name: string) {
  return `${name} ${'.'.repeat(Math.max(NAME_WIDTH - name.length, 2))}`
}

/** Pipeline progress printed as a boot log: `[ OK ] rerank ....... 3 kept ≥ 0.30   142ms`. */
export default function BootLog({ stages }: { stages: StageEvent[] }) {
  if (stages.length === 0) return null
  return (
    <ol className="text-xs leading-relaxed text-term-dim" aria-label="Pipeline trace">
      {stages.map((s) => {
        const done = s.status === 'done'
        return (
          <li key={s.stage} className="term-line-in flex flex-wrap gap-x-2">
            <span className={done ? 'text-term-green' : 'text-term-amber'}>
              {done ? '[ OK ]' : '[ .. ]'}
            </span>
            <span className="whitespace-pre">
              {PARALLEL.has(s.stage) ? '∥ ' : '  '}
              {dotted(LABELS[s.stage] ?? s.stage)}
            </span>
            <span className={done ? '' : 'text-term-amber'}>
              {done ? s.detail || 'done' : 'running'}
            </span>
            {done && s.ms != null && <span className="ml-auto pl-2 tabular-nums text-term-muted">{s.ms}ms</span>}
          </li>
        )
      })}
    </ol>
  )
}
