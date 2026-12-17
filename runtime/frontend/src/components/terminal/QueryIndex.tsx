import { IS_DEMO } from '../../api'
import type { QueryItem } from '../../hooks/useQueryList'

interface Props {
  queries: QueryItem[]
  active?: string
  onSelect: (q: string) => void
  disabled: boolean
}

const STACK = [
  ['GRAPH', 'NEO4J + APOC'],
  ['VECTOR', 'QDRANT HYBRID'],
  ['RERANK', 'MINILM X-ENC'],
  ['VISION', 'CLIP VIT-B/32'],
  ['MODEL', 'LLAMA 3.3 70B'],
]

export default function QueryIndex({ queries, active, onSelect, disabled }: Props) {
  return (
    <nav aria-label="Case files" className="flex flex-col h-full gap-1 text-xs">
      <p className="text-term-amber mb-2">&gt; QUERY_INDEX</p>
      <ul className="flex-1 flex flex-col gap-0.5 overflow-y-auto min-h-0 pr-1">
        {queries.map((q, i) => {
          const isActive = q.query === active
          return (
            <li key={q.query}>
              <button
                onClick={() => onSelect(q.query)}
                disabled={disabled}
                title={q.query}
                aria-current={isActive ? 'true' : undefined}
                className={`w-full text-left px-2 py-1.5 leading-snug disabled:cursor-not-allowed term-focus ${
                  isActive
                    ? 'bg-term-green text-term-bg'
                    : 'text-term-green hover:bg-term-panel hover:text-term-bright disabled:opacity-50'
                }`}
              >
                [{String(i + 1).padStart(2, '0')}] {q.label}
              </button>
            </li>
          )
        })}
      </ul>
      <dl className="shrink-0 mt-3 pt-3 border-t border-dashed border-term-line text-term-dim leading-6 grid grid-cols-[auto_1fr] gap-x-2">
        {STACK.map(([k, v]) => (
          <div key={k} className="contents">
            <dt>{k.padEnd(6, '.')}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
        <dt>MODE..</dt>
        <dd className={`text-right ${IS_DEMO ? 'text-term-amber' : 'text-term-green'}`}>{IS_DEMO ? 'STORED REPLAY' : 'LIVE'}</dd>
      </dl>
    </nav>
  )
}
