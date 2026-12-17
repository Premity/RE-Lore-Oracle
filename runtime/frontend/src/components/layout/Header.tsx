import { useAppStore } from '../../store/appStore'
import { IS_DEMO } from '../../api'

export default function Header() {
  const { clearMessages, setActiveGraph, messages, theme, toggleTheme } = useAppStore()

  function handleClear() {
    clearMessages()
    setActiveGraph(null)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-re-border bg-re-surface shrink-0">
      <div className="flex items-center gap-3">
        <span className="text-re-red-bright font-mono font-semibold tracking-widest uppercase text-sm">
          RE Lore Oracle
        </span>
        {IS_DEMO && (
          <span className="text-[11px] font-mono text-amber-400 border border-amber-700/60 px-2 py-0.5 rounded-full">
            DEMO · STORED RESPONSES
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="text-xs text-re-muted hover:text-re-text font-mono transition-colors"
          >
            Clear
          </button>
        )}
        <button
          onClick={toggleTheme}
          className="text-xs text-re-muted hover:text-re-text font-mono transition-colors"
          aria-label={`Switch to ${theme === 'terminal' ? 'classic' : 'terminal'} theme`}
        >
          {theme === 'terminal' ? 'Classic view' : 'Terminal view'}
        </button>
      </div>
    </header>
  )
}
