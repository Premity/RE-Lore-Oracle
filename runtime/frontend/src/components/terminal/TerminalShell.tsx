import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { useQueryList } from '../../hooks/useQueryList'
import TerminalHeader from './TerminalHeader'
import QueryIndex from './QueryIndex'
import BootScreen from './BootScreen'
import TerminalMessage, { UserLine } from './TerminalMessage'
import TerminalInput from './TerminalInput'
// Cytoscape is the bulk of the bundle: load it only when the map panel renders.
const RelationMap = lazy(() => import('./RelationMap'))

type Tab = 'log' | 'index' | 'map'

const panel = 'border border-term-line bg-term-bg/80 p-3 min-h-0'

export default function TerminalShell({ sendQuery }: { sendQuery: (q: string) => void }) {
  const { messages, isStreaming, activeGraph } = useAppStore()
  const queries = useQueryList()
  const [tab, setTab] = useState<Tab>('log')
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastUserQuery = [...messages].reverse().find((m) => m.role === 'user')?.content
  const lastAnswer = [...messages].reverse().find((m) => m.role === 'assistant')

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  const ask = (q: string) => {
    setTab('log')
    sendQuery(q)
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'log', label: 'LOG' },
    { id: 'index', label: 'INDEX' },
    { id: 'map', label: activeGraph ? `MAP · ${activeGraph.nodes.length}` : 'MAP' },
  ]
  // On small screens one panel shows at a time; on lg+ all three are visible.
  const show = (t: Tab) => (tab === t ? 'flex' : 'hidden lg:flex')

  return (
    <div className="term-root h-full flex flex-col gap-3 p-3 sm:p-4">
      <TerminalHeader />
      {/* One concise announcement per query instead of a live region over streamed tokens. */}
      <p role="status" className="sr-only">
        {isStreaming ? 'Searching the archive…' : lastAnswer ? 'Answer ready.' : ''}
      </p>

      <div role="tablist" aria-label="Panels" className="flex lg:hidden border border-term-line text-xs">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2.5 term-focus ${tab === t.id ? 'bg-term-green text-term-bg' : 'text-term-green'}`}
          >
            [ {t.label} ]
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 flex gap-3">
        <aside className={`${show('index')} ${panel} flex-col w-full lg:w-60 xl:w-64 shrink-0`}>
          <QueryIndex queries={queries} active={lastUserQuery} onSelect={ask} disabled={isStreaming} />
        </aside>

        <main className={`${show('log')} ${panel} flex-col flex-1 min-w-0 px-4 sm:px-5`}>
          <div className="flex-1 overflow-y-auto pr-1 space-y-5 pb-2">
            {messages.length === 0 ? (
              <BootScreen queries={queries} onSelect={ask} disabled={isStreaming} />
            ) : (
              messages.map((m) =>
                m.role === 'user' ? (
                  <UserLine key={m.id} content={m.content} />
                ) : (
                  <TerminalMessage key={m.id} message={m} onAsk={ask} disabled={isStreaming} />
                ),
              )
            )}
            <div ref={bottomRef} />
          </div>
          <TerminalInput onSubmit={ask} disabled={isStreaming} />
        </main>

        <aside className={`${show('map')} ${panel} flex-col w-full lg:w-80 xl:w-[26rem] shrink-0`}>
          <Suspense fallback={<p className="text-xs text-term-muted">&gt; loading relation map…</p>}>
            <RelationMap onAsk={ask} disabled={isStreaming} />
          </Suspense>
        </aside>
      </div>
    </div>
  )
}
