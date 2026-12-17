export interface Source {
  entity_id: string
  title: string
  section: string
  snippet: string
  source_url: string
  /** Cross-encoder rerank score (0–1). Absent on older API builds. */
  score?: number | null
}

export interface ImageResult {
  image_id: string
  path: string
  caption: string
}

export interface GraphNode {
  id: string
  labels: string[]
  name: string
  entity_type?: string
}

export interface GraphEdge {
  source: string
  type: string
  target: string
}

export interface GraphPayload {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface QueryResponse {
  answer: string
  sources: Source[]
  images: ImageResult[]
  graph: GraphPayload
}

/** LangGraph node names, in pipeline order. */
export type PipelineStageName =
  | 'classify_query'
  | 'graph_retrieval'
  | 'vector_retrieval'
  | 'rerank'
  | 'image_retrieval'
  | 'assemble_evidence'
  | 'generate_answer'

export interface StageEvent {
  stage: PipelineStageName
  status: 'running' | 'done'
  ms?: number
  detail?: string
}

/** Extra retrieval internals shown in the UI's verbose view. */
export interface PipelineTrace {
  cypher?: string
  rerank?: { title: string; section: string; score: number; kept: boolean }[]
}

export interface Suggestion {
  id: string
  query: string
}

export interface StreamToken {
  token?: string
  stage?: PipelineStageName
  status?: StageEvent['status']
  ms?: number
  detail?: string
  done?: boolean
  answer?: string
  sources?: Source[]
  images?: ImageResult[]
  graph?: GraphPayload
  trace?: PipelineTrace
  /** Demo mode: closest stored queries when the input didn't match one. */
  suggestions?: Suggestion[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  images?: ImageResult[]
  graph?: GraphPayload
  stages?: StageEvent[]
  trace?: PipelineTrace
  suggestions?: Suggestion[]
  isStreaming?: boolean
}

export type Theme = 'classic' | 'terminal'

/** Readable record for one graph entity, shown in the relation map's record panel. */
export interface EntityRecord {
  id: string
  title: string
  /** Lead text from the entity's article; absent when no text is stored. */
  summary?: string
  section?: string
  url?: string
  image?: { path: string; caption: string }
  /** Shown in place of the summary when it is absent (e.g. a demo notice). */
  note?: string
}
