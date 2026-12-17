
export interface QueryItem {
  query: string
  /** Short uppercase label for the terminal index, e.g. "NEMESIS / TYRANT". */
  label: string
}

const LIVE_QUERIES: QueryItem[] = [
  { query: 'Who is connected to Umbrella through direct employment and outbreak events?', label: 'UMBRELLA NETWORK' },
  { query: 'Which games connect Leon S. Kennedy and Ada Wong?', label: 'LEON ⇄ ADA' },
  { query: 'What enemies are related to Tyrant lineage?', label: 'TYRANT LINEAGE' },
  { query: 'What does Jill Valentine look like across different games?', label: 'JILL VALENTINE · VISUAL' },
  { query: 'Which concept art items relate to Nemesis?', label: 'NEMESIS · CONCEPT ART' },
]

/** Sample queries shown in the query index and on the start screen. */
export function useQueryList(): QueryItem[] {
  return LIVE_QUERIES
}
