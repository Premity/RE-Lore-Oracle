// Static demo backend: replays stored query responses with realistic pipeline
// timing so the UI behaves exactly as it does against the live FastAPI server.
// Data lives in public/demo/ and is fetched lazily.

import type {
  EntityRecord,
  GraphEdge,
  GraphNode,
  GraphPayload,
  ImageResult,
  PipelineStageName,
  PipelineTrace,
  Source,
  StreamToken,
} from '../../types'
import { MATCH_THRESHOLD, prepareIndex, rankMatches, type DemoIndexEntry } from './matcher'

const DATA_ROOT = `${import.meta.env.BASE_URL}demo/`

interface DemoStage {
  name: PipelineStageName
  ms: number
  detail: string
}

export interface DemoQuery {
  id: string
  query: string
  stages: DemoStage[]
  trace?: PipelineTrace
  answer: string
  sources: Source[]
  images: ImageResult[]
  graph: GraphPayload
}

interface DemoIndex {
  queries: DemoIndexEntry[]
}

// ── data loading ────────────────────────────────────────────────────────────

let indexPromise: Promise<{ entries: DemoIndexEntry[]; prepared: ReturnType<typeof prepareIndex> }> | null = null

function loadIndex() {
  indexPromise ??= fetch(`${DATA_ROOT}index.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Demo index missing (${r.status})`)
      return r.json() as Promise<DemoIndex>
    })
    .then((idx) => ({ entries: idx.queries, prepared: prepareIndex(idx.queries) }))
    .catch((err) => {
      indexPromise = null // allow a retry on the next query
      throw err
    })
  return indexPromise
}

const queryCache = new Map<string, Promise<DemoQuery>>()

function loadQuery(id: string): Promise<DemoQuery> {
  let p = queryCache.get(id)
  if (!p) {
    p = fetch(`${DATA_ROOT}queries/${id}.json`).then((r) => {
      if (!r.ok) throw new Error(`Demo query ${id} missing (${r.status})`)
      return r.json() as Promise<DemoQuery>
    })
    queryCache.set(id, p)
  }
  return p
}

/** Stored image paths are relative to public/; make them work under any base path. */
function resolveAsset(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith(import.meta.env.BASE_URL)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
}

/** Public helpers for the UI (query list, deep links). */
export async function listDemoQueries(): Promise<DemoIndexEntry[]> {
  return (await loadIndex()).entries
}

// ── replay ──────────────────────────────────────────────────────────────────

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, reducedMotion() ? Math.min(ms, 30) : ms))
}

const jitter = (base: number, spread: number) => base + Math.random() * spread

/** Real stage timings are tens of ms; stretch them so the trace is readable. */
const stageDelay = (ms: number) => Math.min(Math.max(ms * 2.2, 160), 900)

/** Split text into small chunks (1–3 words + trailing whitespace), like LLM tokens. */
function chunkText(text: string): string[] {
  const words = text.match(/\S+\s*/g) ?? []
  const chunks: string[] = []
  for (let i = 0; i < words.length; ) {
    const n = 1 + Math.floor(Math.random() * 3)
    chunks.push(words.slice(i, i + n).join(''))
    i += n
  }
  return chunks
}

async function* streamText(text: string): AsyncGenerator<StreamToken> {
  for (const chunk of chunkText(text)) {
    await sleep(jitter(18, 34))
    yield { token: chunk }
  }
}

async function* replayStages(stages: DemoStage[]): AsyncGenerator<StreamToken> {
  const byName = new Map(stages.map((s) => [s.name, s]))
  const done = (s: DemoStage): StreamToken => ({ stage: s.name, status: 'done', ms: s.ms, detail: s.detail })
  const running = (name: PipelineStageName): StreamToken => ({ stage: name, status: 'running' })

  const classify = byName.get('classify_query')
  if (classify) {
    yield running('classify_query')
    await sleep(stageDelay(classify.ms))
    yield done(classify)
  }

  // graph_retrieval ∥ vector_retrieval: both start together, finish in ms order.
  const parallel = (['graph_retrieval', 'vector_retrieval'] as const)
    .map((n) => byName.get(n))
    .filter((s): s is DemoStage => !!s)
    .sort((a, b) => a.ms - b.ms)
  for (const s of parallel) yield running(s.name)
  let elapsed = 0
  for (const s of parallel) {
    const target = stageDelay(s.ms)
    await sleep(Math.max(target - elapsed, 60))
    elapsed = Math.max(target, elapsed + 60)
    yield done(s)
  }

  for (const name of ['rerank', 'image_retrieval', 'assemble_evidence'] as const) {
    const s = byName.get(name)
    if (!s) continue
    yield running(name)
    await sleep(stageDelay(s.ms))
    yield done(s)
  }
}

/** Suggestions are delivered separately (rendered as buttons), not in the text. */
function fallbackAnswer(input: string): string {
  return (
    `**NO INDEXED RECORD MATCHES** "${input.trim()}".\n\n` +
    `This is a static demo: answers are pre-computed for a fixed set of case files, ` +
    `so questions outside that set can't be answered here. ` +
    `The full system runs the live pipeline against Neo4j, Qdrant and Llama 3.3.\n\n` +
    `Closest records on file:`
  )
}

export async function* streamQuery(query: string): AsyncGenerator<StreamToken> {
  const { entries, prepared } = await loadIndex()
  const ranked = rankMatches(query, prepared)
  const best = ranked[0]

  if (!best || best.score < MATCH_THRESHOLD) {
    const pool = ranked.some((r) => r.score > 0) ? ranked : entries.map((entry) => ({ entry, score: 0 }))
    const suggestions = pool.slice(0, 3).map((r) => ({ id: r.entry.id, query: r.entry.query }))
    yield { stage: 'classify_query', status: 'running' }
    await sleep(220)
    yield { stage: 'classify_query', status: 'done', ms: 9, detail: 'no indexed entities matched' }
    const answer = fallbackAnswer(query)
    yield* streamText(answer)
    yield {
      done: true,
      answer,
      sources: [],
      images: [],
      graph: { nodes: [], edges: [] },
      suggestions,
    }
    return
  }

  const record = await loadQuery(best.entry.id)
  yield* replayStages(record.stages)

  const gen = record.stages.find((s) => s.name === 'generate_answer')
  yield { stage: 'generate_answer', status: 'running' }
  await sleep(jitter(250, 200)) // time-to-first-token
  yield* streamText(record.answer)
  if (gen) yield { stage: 'generate_answer', status: 'done', ms: gen.ms, detail: gen.detail }

  yield {
    done: true,
    answer: record.answer,
    sources: record.sources,
    images: record.images.map((img) => ({ ...img, path: resolveAsset(img.path) })),
    graph: record.graph,
    trace: record.trace,
  }
}

// ── other endpoints ─────────────────────────────────────────────────────────

/** Lead text for an entity, pre-extracted from the wiki (public/demo/entities/). */
export async function fetchEntityRecord(entityId: string): Promise<EntityRecord | null> {
  const res = await fetch(`${DATA_ROOT}entities/${encodeURIComponent(entityId)}.json`)
  // A missing file is a 404 on Pages, but dev servers answer with index.html: treat
  // anything that isn't JSON as "no record".
  if (res.ok && res.headers.get('content-type')?.includes('json')) {
    const rec = (await res.json()) as EntityRecord
    return rec.image ? { ...rec, image: { ...rec.image, path: resolveAsset(rec.image.path) } } : rec
  }
  // Not every entity in the graph has bundled text: say so plainly.
  return {
    id: entityId,
    title: entityId,
    note: 'DEMO MODE · FULL RECORD UNAVAILABLE. This entity is mapped in the knowledge graph, but its article text is not bundled with the static demo.',
  }
}

export async function fetchEntitySubgraph(entityId: string): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  const res = await fetch(`${DATA_ROOT}subgraphs/${encodeURIComponent(entityId)}.json`)
  if (!res.ok) throw new Error(`No stored subgraph for ${entityId}`)
  return res.json()
}

export async function searchEntities(q: string): Promise<{ results: unknown[] }> {
  const { prepared } = await loadIndex()
  const results = rankMatches(q, prepared)
    .filter((r) => r.score > 0)
    .slice(0, 5)
    .map((r) => ({ id: r.entry.id, query: r.entry.query, score: r.score }))
  return { results }
}

export async function healthCheck(): Promise<{ status: string; services: Record<string, string> }> {
  return { status: 'ok', services: { mode: 'demo' } }
}
