import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { IS_DEMO, listDemoQueries } from '../../api'

const LIVE_QUERIES = [
  "Who is connected to Umbrella through direct employment and outbreak events?",
  "Which games connect Leon S. Kennedy and Ada Wong?",
  "What enemies are related to Tyrant lineage?",
  "What does Jill Valentine look like across different games?",
  "Which concept art items relate to Nemesis?",
]

interface QueryItem {
  query: string
  label?: string
}

interface SidebarProps {
  onSelect?: (query: string) => void
}

export default function Sidebar({ onSelect }: SidebarProps) {
  const { messages, isStreaming } = useAppStore()
  const lastUserQuery = [...messages].reverse().find((m) => m.role === 'user')?.content
  const [queries, setQueries] = useState<QueryItem[]>(
    IS_DEMO ? [] : LIVE_QUERIES.map((query) => ({ query })),
  )

  useEffect(() => {
    if (!IS_DEMO) return
    listDemoQueries()
      .then((entries) => setQueries(entries.map((e) => ({ query: e.query, label: e.label }))))
      .catch(() => setQueries([]))
  }, [])

  return (
    <aside className="w-64 border-r border-re-border bg-re-surface-2 bg-opacity-40 flex flex-col shrink-0">
      <div className="p-4 flex flex-col h-full overflow-y-auto">
        <p className="text-base text-re-red-bright uppercase tracking-wider mb-3 font-mono font-bold text-center">Demo Queries</p>
        <ul className="space-y-2 flex flex-col flex-1">
          {queries.map(({ query }) => (
            <li key={query}>
              <button
                onClick={() => onSelect?.(query)}
                disabled={isStreaming}
                className={`w-full text-left text-xs px-3 py-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-black ${
                  lastUserQuery === query
                    ? 'border border-re-red text-white'
                    : 'text-re-text hover:text-white border border-transparent'
                }`}
              >
                {query}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
