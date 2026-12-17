import { useEffect, useState } from 'react'
import { IS_DEMO, listDemoQueries } from '../api'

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

/** Sample queries: the stored demo index in demo builds, a fixed list against the live API. */
export function useQueryList(): QueryItem[] {
  const [items, setItems] = useState<QueryItem[]>(IS_DEMO ? [] : LIVE_QUERIES)

  useEffect(() => {
    if (!IS_DEMO) return
    let cancelled = false
    listDemoQueries()
      .then((entries) => {
        if (!cancelled) setItems(entries.map((e) => ({ query: e.query, label: e.label })))
      })
      .catch(() => {
        if (!cancelled) setItems([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  return items
}
