import { IS_DEMO } from '../../api'
import { useAppStore } from '../../store/appStore'

function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
      <g fill="none" stroke="#ff5a4e" strokeWidth="2">
        <circle cx="14" cy="14" r="12" />
        <path d="M14 2v24M2 14h24M5.5 5.5l17 17M22.5 5.5l-17 17" />
      </g>
    </svg>
  )
}

export default function TerminalHeader() {
  const { messages, clearMessages, setActiveGraph, setSelectedNode, toggleTheme, isStreaming } = useAppStore()

  function clear() {
    clearMessages()
    setActiveGraph(null)
    setSelectedNode(null)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-term-line px-4 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <Mark />
        <h1 className="font-crt text-2xl sm:text-[28px] leading-none text-term-bright term-glow tracking-wide truncate">
          RE LORE ORACLE <span className="hidden md:inline text-term-dim">// RESEARCH ARCHIVE</span>
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
        <span className="text-term-amber">
          {IS_DEMO ? 'DEMO MODE · STORED RESPONSES' : 'LIVE PIPELINE'}
        </span>
        <span className="hidden lg:inline text-term-dim">ACCESS LEVEL: GUEST</span>
        {messages.length > 0 && (
          <button onClick={clear} disabled={isStreaming} className="text-term-green hover:text-term-bright disabled:opacity-40 term-focus">
            [ CLEAR ]
          </button>
        )}
        <button onClick={toggleTheme} className="text-term-green hover:text-term-bright term-focus">
          [ CLASSIC VIEW ]
        </button>
      </div>
    </header>
  )
}
