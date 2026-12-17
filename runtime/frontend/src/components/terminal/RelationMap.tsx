import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import cytoscape from 'cytoscape'
import { useAppStore } from '../../store/appStore'
import { fetchEntitySubgraph } from '../../api'
import EntityRecordPanel from './EntityRecordPanel'
import type { GraphPayload } from '../../types'

// Each type differs in lightness as well as hue so they stay distinguishable.
export const TYPE_COLORS: Record<string, string> = {
  Character: '#ff8a80',
  Enemy: '#ffb347',
  Virus: '#f5e663',
  Organization: '#c9a0ff',
  Game: '#7fc8ff',
  Location: '#9fe8a0',
  Weapon: '#d0d0d0',
}
const FALLBACK_COLOR = '#6fae70'
const MAX_NODES = 60

/** Push apart any node boxes that still overlap after the force layout (labels are wide). */
function resolveOverlaps(cy: cytoscape.Core, gap = 6) {
  const nodes = cy.nodes().toArray()
  for (let iter = 0; iter < 40; iter++) {
    let moved = false
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i].boundingBox({})
        const b = nodes[j].boundingBox({})
        const ox = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) + gap
        const oy = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) + gap
        if (ox <= 0 || oy <= 0) continue
        moved = true
        const pa = nodes[i].position()
        const pb = nodes[j].position()
        // Separate along the axis needing the smaller push (usually vertical for wide labels).
        if (oy <= ox) {
          const d = (pa.y <= pb.y ? -1 : 1) * (oy / 2)
          nodes[i].position({ x: pa.x, y: pa.y + d })
          nodes[j].position({ x: pb.x, y: pb.y - d })
        } else {
          const d = (pa.x <= pb.x ? -1 : 1) * (ox / 2)
          nodes[i].position({ x: pa.x + d, y: pa.y })
          nodes[j].position({ x: pb.x - d, y: pb.y })
        }
      }
    }
    if (!moved) break
  }
}

const typeOf = (labels?: string[]) => labels?.find((l) => l in TYPE_COLORS) ?? labels?.[0] ?? 'Entity'

function mergeGraphs(base: GraphPayload, extra: GraphPayload): GraphPayload {
  const ids = new Set(base.nodes.map((n) => n.id))
  const nodes = [...base.nodes]
  for (const n of extra.nodes) {
    if (nodes.length >= MAX_NODES) break
    if (!ids.has(n.id)) {
      ids.add(n.id)
      nodes.push(n)
    }
  }
  const edgeKey = (e: { source: string; type: string; target: string }) => `${e.source}|${e.type}|${e.target}`
  const seen = new Set(base.edges.map(edgeKey))
  const edges = [...base.edges]
  for (const e of extra.edges) {
    if (ids.has(e.source) && ids.has(e.target) && !seen.has(edgeKey(e))) {
      seen.add(edgeKey(e))
      edges.push(e)
    }
  }
  return { nodes, edges }
}

interface Props {
  onAsk: (q: string) => void
  disabled: boolean
}

export default function RelationMap({ onAsk, disabled }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<cytoscape.Core | null>(null)
  const { activeGraph, selectedNode, setSelectedNode, setActiveGraph, messages } = useAppStore()
  const pendingLayout = useRef(false)
  const [mapOpen, setMapOpen] = useState(true)
  const [expandState, setExpandState] = useState<{ id: string; status: 'loading' | 'empty' } | null>(null)

  // The answer's top-ranked source is the focus entity, outlined in red.
  const focusId = useMemo(() => {
    const last = [...messages].reverse().find((m) => m.role === 'assistant' && m.sources?.length)
    return last?.sources?.[0]?.entity_id ?? null
  }, [messages])

  function runLayout(cy: cytoscape.Core, growing: boolean) {
    const width = cy.width()
    const height = cy.height()
    pendingLayout.current = width === 0 || height === 0
    if (pendingLayout.current || cy.nodes().length === 0) return
    // Lay out into the panel's actual shape (usually tall and narrow) so the
    // fitted graph stays readable instead of shrinking to a square.
    const layout = cy.layout({
      name: 'cose',
      nodeDimensionsIncludeLabels: true,
      animate: growing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      randomize: !growing,
      nodeRepulsion: () => 14000,
      nodeOverlap: 40,
      idealEdgeLength: () => 75,
      gravity: 0.3,
      numIter: 2500,
      padding: 20,
      boundingBox: { x1: 0, y1: 0, w: width, h: height },
    } as cytoscape.CoseLayoutOptions)
    layout.one('layoutstop', () => {
      resolveOverlaps(cy)
      cy.fit(undefined, 20)
    })
    layout.run()
  }

  const onTap = useCallback((evt: cytoscape.EventObject) => setSelectedNode(evt.target.id()), [setSelectedNode])
  const onBgTap = useCallback(
    (evt: cytoscape.EventObject) => evt.target === cyRef.current && setSelectedNode(null),
    [setSelectedNode],
  )

  useEffect(() => {
    if (!containerRef.current) return
    const cy = cytoscape({
      container: containerRef.current,
      elements: [],
      minZoom: 0.3,
      maxZoom: 2.5,
      style: [
        {
          selector: 'node',
          style: {
            shape: 'rectangle',
            width: 'label',
            height: 24,
            padding: '7px',
            'background-color': '#070a07',
            'border-width': 1,
            'border-color': (ele: cytoscape.NodeSingular) => TYPE_COLORS[typeOf(ele.data('labels'))] ?? FALLBACK_COLOR,
            label: (ele: cytoscape.NodeSingular) => String(ele.data('name') ?? ele.id()).toUpperCase(),
            color: (ele: cytoscape.NodeSingular) => TYPE_COLORS[typeOf(ele.data('labels'))] ?? FALLBACK_COLOR,
            'font-family': 'IBM Plex Mono, monospace',
            'font-size': 10,
            'text-valign': 'center',
            'text-halign': 'center',
          },
        },
        {
          selector: 'node[?focus]',
          style: { 'border-color': '#ff5a4e', 'border-width': 2, color: '#ff8a80', 'font-weight': 700 },
        },
        {
          selector: 'edge',
          style: {
            width: 1,
            'line-color': '#2f5a30',
            'line-style': 'dashed',
            'line-dash-pattern': [3, 3],
            'curve-style': 'straight',
            'target-arrow-shape': 'triangle-backcurve',
            'target-arrow-color': '#2f5a30',
            'arrow-scale': 0.7,
          },
        },
        {
          selector: 'node:selected',
          style: { 'background-color': '#16301a', 'border-width': 2 },
        },
        {
          selector: 'edge.hl',
          style: {
            'line-color': '#9fe8a0',
            'target-arrow-color': '#9fe8a0',
            'line-style': 'solid',
            label: 'data(type)',
            color: '#c8ffc9',
            'font-family': 'IBM Plex Mono, monospace',
            'font-size': 7,
            'text-background-color': '#070a07',
            'text-background-opacity': 1,
            'text-background-padding': '2px',
            'text-rotation': 'autorotate',
          },
        },
      ],
    })
    cy.on('tap', 'node', onTap)
    cy.on('tap', onBgTap)
    cyRef.current = cy
    if (import.meta.env.DEV) (window as unknown as { __cy?: cytoscape.Core }).__cy = cy // test hook
    const ro = new ResizeObserver(() => {
      cy.resize()
      // A layout computed while the panel was hidden (mobile tabs) has no
      // real dimensions: redo it the first time the panel becomes visible.
      if (pendingLayout.current && cy.width() > 0 && cy.height() > 0) runLayout(cy, false)
      // Panel shrank/grew (details panel, window resize): keep the whole graph in view.
      else if (cy.nodes().length > 0 && cy.width() > 0) cy.fit(undefined, 20)
    })
    ro.observe(containerRef.current)
    return () => {
      ro.disconnect()
      cy.destroy()
      cyRef.current = null
    }
  }, [onTap, onBgTap])

  // Re-render elements when the graph changes; keep existing positions when expanding.
  useEffect(() => {
    const cy = cyRef.current
    if (!cy || !activeGraph) return
    const existing = new Set(cy.nodes().map((n) => n.id()))
    const growing = activeGraph.nodes.some((n) => existing.has(n.id)) && existing.size > 0
    const anchor = growing && selectedNode ? cy.getElementById(selectedNode).position() : undefined

    cy.batch(() => {
      const keep = new Set(activeGraph.nodes.map((n) => n.id))
      cy.nodes().filter((n) => !keep.has(n.id())).remove()
      cy.edges().remove()
      for (const n of activeGraph.nodes) {
        const el = cy.getElementById(n.id)
        if (el.nonempty()) {
          el.data({ ...n, focus: n.id === focusId })
        } else {
          cy.add({
            data: { ...n, focus: n.id === focusId },
            position: anchor ? { x: anchor.x + Math.random() * 40 - 20, y: anchor.y + Math.random() * 40 - 20 } : undefined,
          })
        }
      }
      activeGraph.edges.forEach((e, i) => {
        if (cy.getElementById(e.source).nonempty() && cy.getElementById(e.target).nonempty()) {
          cy.add({ data: { id: `e${i}-${e.source}-${e.target}`, source: e.source, target: e.target, type: e.type } })
        }
      })
    })

    runLayout(cy, growing)
  }, [activeGraph, focusId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight the selected node's edges.
  useEffect(() => {
    const cy = cyRef.current
    if (!cy) return
    cy.edges().removeClass('hl')
    cy.nodes().unselect()
    if (selectedNode) {
      const n = cy.getElementById(selectedNode)
      n.select()
      n.connectedEdges().addClass('hl')
    }
    setExpandState(null)
  }, [selectedNode, activeGraph])

  async function expand(id: string) {
    if (!activeGraph) return
    setExpandState({ id, status: 'loading' })
    try {
      const sub = await fetchEntitySubgraph(id)
      const merged = mergeGraphs(activeGraph, sub)
      if (merged.nodes.length === activeGraph.nodes.length && merged.edges.length === activeGraph.edges.length) {
        setExpandState({ id, status: 'empty' })
      } else {
        setActiveGraph(merged)
      }
    } catch {
      setExpandState({ id, status: 'empty' })
    }
  }

  const node = activeGraph?.nodes.find((n) => n.id === selectedNode)
  const types = [...new Set(activeGraph?.nodes.map((n) => typeOf(n.labels)) ?? [])]

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden text-xs">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <p className="text-term-amber">&gt; RELATION_MAP</p>
        <div className="flex items-baseline gap-3">
          {activeGraph && (
            <p className="text-term-dim tabular-nums">
              {activeGraph.nodes.length}n · {activeGraph.edges.length}e
            </p>
          )}
          <button
            onClick={() => setMapOpen((o) => !o)}
            aria-expanded={mapOpen}
            aria-controls="relation-map-canvas"
            className="text-term-green hover:text-term-bright term-focus"
          >
            [ {mapOpen ? '− HIDE MAP' : '+ SHOW MAP'} ]
          </button>
        </div>
      </div>

      {/* Hidden (not unmounted) when collapsed, so Cytoscape keeps its state; the
          ResizeObserver re-fits or re-lays it out when it becomes visible again. */}
      <div id="relation-map-canvas" className={`relative flex-1 min-h-[120px] border border-term-line ${mapOpen ? '' : 'hidden'}`}>
        <div ref={containerRef} className="absolute inset-0" role="img" aria-label="Knowledge graph of entities related to the answer" />
        {!activeGraph && (
          <p className="absolute inset-0 grid place-items-center text-term-muted px-4 text-center">
            NO SUBGRAPH LOADED
            <br />
            run a query to map relations
          </p>
        )}
      </div>

      {types.length > 0 && mapOpen && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 mt-2" aria-label="Legend">
          {types.map((t) => (
            <li key={t} className="flex items-center gap-1.5 text-term-dim">
              <span className="w-2.5 h-2.5 border" style={{ borderColor: TYPE_COLORS[t] ?? FALLBACK_COLOR }} aria-hidden="true" />
              {t.toUpperCase()}
            </li>
          ))}
        </ul>
      )}

      {activeGraph && activeGraph.nodes.length > 0 && (
        <div className="mt-2 flex items-center gap-2">
          <label htmlFor="entity-select" className="text-term-dim shrink-0">INSPECT</label>
          <select
            id="entity-select"
            value={selectedNode ?? ''}
            onChange={(e) => setSelectedNode(e.target.value || null)}
            className="flex-1 min-w-0 bg-term-bg border border-term-line text-term-green px-1.5 py-1.5 term-focus"
          >
            <option value="">select an entity…</option>
            {[...activeGraph.nodes]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({typeOf(n.labels).toLowerCase()})
                </option>
              ))}
          </select>
        </div>
      )}

      {node && activeGraph ? (
        <div className={`mt-2 border border-term-line p-2.5 overflow-y-auto min-h-0 ${mapOpen ? 'max-h-[45%] min-h-[88px]' : 'flex-1'}`}>
          <EntityRecordPanel
            node={node}
            graph={activeGraph}
            typeOf={typeOf}
            colorOf={(t) => TYPE_COLORS[t] ?? FALLBACK_COLOR}
            onSelect={setSelectedNode}
            onExpand={() => expand(node.id)}
            onQuery={() => onAsk(`Tell me about ${node.name}`)}
            expandLabel={expandState?.id === node.id && expandState.status === 'loading' ? 'EXPANDING…' : 'EXPAND'}
            expandNote={expandState?.id === node.id && expandState.status === 'empty' ? 'no further records on file' : undefined}
            disabled={disabled}
          />
        </div>
      ) : (
        !mapOpen && (
          <p className="mt-3 text-term-muted">select an entity to open its record</p>
        )
      )}
    </div>
  )
}
