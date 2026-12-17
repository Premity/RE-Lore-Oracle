import { useAppStore } from '../../store/appStore'
import { useQueryList } from '../../hooks/useQueryList'

interface SidebarProps {
  onSelect?: (query: string) => void
}

export default function Sidebar({ onSelect }: SidebarProps) {
  const { messages, isStreaming } = useAppStore()
  const lastUserQuery = [...messages].reverse().find((m) => m.role === 'user')?.content
  const queries = useQueryList()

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
