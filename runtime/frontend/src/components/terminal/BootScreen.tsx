import { useEffect, useState } from 'react'
import { IS_DEMO } from '../../api'
import type { QueryItem } from '../../hooks/useQueryList'

type Line = { status?: 'OK' | '!!'; text: string; detail?: string }

function bootLines(count: number): Line[] {
  const lines: Line[] = [
    { status: 'OK', text: 'mounting knowledge graph', detail: 'neo4j · apoc' },
    { status: 'OK', text: 'loading text index', detail: 'qdrant/lore_text · dense+bm25' },
    { status: 'OK', text: 'loading image index', detail: 'qdrant/concept_art · clip vit-b/32' },
    { status: 'OK', text: 'warming cross-encoder', detail: 'ms-marco-minilm-l6' },
    { status: 'OK', text: 'linking language model', detail: 'llama-3.3-70b · groq' },
  ]
  if (IS_DEMO) lines.push({ status: '!!', text: 'demo mode', detail: 'responses are pre-computed' })
  lines.push({ text: count > 0 ? `READY. ${count} case files on record.` : 'READY.' })
  return lines
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface Props {
  queries: QueryItem[]
  onSelect: (q: string) => void
  disabled: boolean
}

/** Empty state: a short boot sequence, the pipeline at a glance, and suggested queries. */
export default function BootScreen({ queries, onSelect, disabled }: Props) {
  const lines = bootLines(queries.length)
  const [shown, setShown] = useState(() => (reducedMotion() ? lines.length : 0))

  useEffect(() => {
    if (shown >= lines.length) return
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 250 : 170)
    return () => clearTimeout(t)
  }, [shown, lines.length])

  const done = shown >= lines.length

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-crt text-4xl sm:text-5xl text-term-bright term-glow leading-none">RE LORE ORACLE</h1>
        <p className="mt-2 text-sm text-term-dim">
          Graph-augmented retrieval over the Resident Evil wiki: knowledge graph, hybrid vector search,
          cross-encoder reranking and image retrieval, orchestrated with LangGraph.
        </p>
      </header>

      <ol className="text-xs leading-relaxed" aria-live="polite">
        {lines.slice(0, shown).map((l, i) => (
          <li key={i} className="term-line-in flex flex-wrap gap-x-2">
            {l.status ? (
              <>
                <span className={l.status === 'OK' ? 'text-term-green' : 'text-term-amber'}>[ {l.status} ]</span>
                <span className="whitespace-pre text-term-dim">{`${l.text} ${'.'.repeat(Math.max(26 - l.text.length, 2))}`}</span>
                <span className={l.status === 'OK' ? 'text-term-dim' : 'text-term-amber'}>{l.detail}</span>
              </>
            ) : (
              <span className="text-term-bright mt-1">{l.text}</span>
            )}
          </li>
        ))}
        {!done && <li><span className="term-cursor" aria-hidden="true" /></li>}
      </ol>

      {done && (
        <>
          <figure className="term-line-in border border-term-line p-3 text-[11px] text-term-dim overflow-x-auto">
            <figcaption className="text-term-amber mb-2">PIPELINE</figcaption>
            <pre className="leading-5">{`                   ┌─ graph_retrieval ──┐
classify_query ────┤                    ├── rerank ── [image_retrieval] ── assemble ── generate
                   └─ vector_retrieval ─┘`}</pre>
          </figure>

          {queries.length > 0 && (
            <section className="term-line-in">
              <p className="text-xs text-term-amber mb-2">&gt; SUGGESTED QUERIES</p>
              <ul className="grid sm:grid-cols-2 gap-2">
                {queries.slice(0, 6).map((q) => (
                  <li key={q.query}>
                    <button
                      onClick={() => onSelect(q.query)}
                      disabled={disabled}
                      className="w-full h-full text-left text-sm border border-term-line px-3 py-2.5 text-term-green hover:border-term-green hover:bg-term-panel hover:text-term-bright disabled:opacity-40 term-focus"
                    >
                      <span className="text-term-amber">›</span> {q.query}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
