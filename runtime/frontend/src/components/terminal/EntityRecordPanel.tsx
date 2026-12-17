import { useEffect, useState } from 'react'
import { fetchEntityRecord } from '../../api'
import type { EntityRecord, GraphNode, GraphPayload } from '../../types'

// Records rarely change within a session: cache them (including "no record").
const cache = new Map<string, Promise<EntityRecord | null>>()
function loadRecord(id: string) {
  let p = cache.get(id)
  if (!p) {
    p = fetchEntityRecord(id).catch(() => null)
    cache.set(id, p)
  }
  return p
}

interface Props {
  node: GraphNode
  graph: GraphPayload
  typeOf: (labels?: string[]) => string
  colorOf: (type: string) => string
  onSelect: (id: string) => void
  onExpand: () => void
  onQuery: () => void
  expandLabel: string
  expandNote?: string
  disabled: boolean
}

/** Dossier for one graph entity: lead text, image, connections and actions. */
export default function EntityRecordPanel({
  node, graph, typeOf, colorOf, onSelect, onExpand, onQuery, expandLabel, expandNote, disabled,
}: Props) {
  const [record, setRecord] = useState<EntityRecord | null | undefined>(undefined)

  useEffect(() => {
    let live = true
    setRecord(undefined)
    loadRecord(node.id).then((r) => live && setRecord(r))
    return () => {
      live = false
    }
  }, [node.id])

  const byId = new Map(graph.nodes.map((n) => [n.id, n]))
  const links = graph.edges
    .filter((e) => e.source === node.id || e.target === node.id)
    .map((e) => {
      const outgoing = e.source === node.id
      const other = byId.get(outgoing ? e.target : e.source)
      return other ? { other, type: e.type, outgoing } : null
    })
    .filter((x): x is { other: GraphNode; type: string; outgoing: boolean } => !!x)
  const games = links.filter((l) => typeOf(l.other.labels) === 'Game')
  const others = links.filter((l) => typeOf(l.other.labels) !== 'Game')
  const type = typeOf(node.labels)

  return (
    <article className="term-line-in space-y-3" aria-label={`Record: ${node.name}`}>
      <header className="flex gap-3">
        {record?.image && (
          <img
            src={record.image.path}
            alt={record.image.caption}
            className="w-16 h-20 object-cover object-top border border-term-line shrink-0"
          />
        )}
        <div className="min-w-0">
          <p className="text-[11px] text-term-amber">SUBJECT RECORD</p>
          <h3 className="text-sm text-term-bright leading-snug">{node.name.toUpperCase()}</h3>
          <p className="text-term-dim">
            <span style={{ color: colorOf(type) }}>{type.toUpperCase()}</span> · {links.length} link{links.length === 1 ? '' : 's'}
          </p>
          <p className="text-term-muted truncate">{node.id}</p>
        </div>
      </header>

      <section>
        {record === undefined ? (
          <p className="text-term-dim">retrieving record<span className="term-cursor" aria-hidden="true" /></p>
        ) : record?.summary ? (
          <>
            <p className="text-[#d8ffd9] leading-relaxed whitespace-pre-line">{record.summary}</p>
            {record.url && (
              <p className="mt-1.5 text-term-dim">
                {record.section && <>§{record.section.toLowerCase()} · </>}
                <a href={record.url} target="_blank" rel="noopener noreferrer" className="text-term-amber hover:text-term-bright underline-offset-2 hover:underline term-focus">
                  full article ↗
                </a>
              </p>
            )}
          </>
        ) : (
          <p className="border border-dashed border-term-amber/60 px-2 py-1.5 text-term-amber">
            [ !! ] {record?.note ?? 'FULL RECORD UNAVAILABLE: no article text is stored for this entity.'}
            {record?.url && (
              <>
                {' '}
                <a href={record.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-term-bright term-focus">
                  open wiki ↗
                </a>
              </>
            )}
          </p>
        )}
      </section>

      {others.length > 0 && (
        <section>
          <p className="text-term-dim mb-1">CONNECTIONS · {others.length}</p>
          <ul className="space-y-0.5">
            {others.map((l, i) => (
              <li key={`${l.other.id}-${l.type}-${i}`}>
                <button
                  onClick={() => onSelect(l.other.id)}
                  className="w-full text-left flex gap-2 px-1 py-0.5 hover:bg-term-panel term-focus"
                  title={`Inspect ${l.other.name}`}
                >
                  <span className="text-term-muted shrink-0 w-24 truncate">
                    {l.outgoing ? '→' : '←'} {l.type.toLowerCase()}
                  </span>
                  <span className="truncate" style={{ color: colorOf(typeOf(l.other.labels)) }}>{l.other.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {games.length > 0 && (
        <section>
          <p className="text-term-dim mb-1">APPEARS IN · {games.length}</p>
          <p className="flex flex-wrap gap-x-2 gap-y-0.5">
            {games.map((l, i) => (
              <button key={l.other.id} onClick={() => onSelect(l.other.id)} className="text-left hover:text-term-bright term-focus" style={{ color: colorOf('Game') }}>
                {l.other.name}{i < games.length - 1 ? ' ·' : ''}
              </button>
            ))}
          </p>
        </section>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        <button onClick={onExpand} className="text-term-amber hover:text-term-bright disabled:opacity-50 term-focus">
          [ {expandLabel} ]
        </button>
        <button onClick={onQuery} disabled={disabled} className="text-term-amber hover:text-term-bright disabled:opacity-50 term-focus">
          [ QUERY ]
        </button>
      </div>
      {expandNote && <p className="text-term-dim">{expandNote}</p>}
    </article>
  )
}
