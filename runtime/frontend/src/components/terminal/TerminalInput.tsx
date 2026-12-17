import { useRef, useState, type KeyboardEvent } from 'react'
import { useAppStore } from '../../store/appStore'

interface Props {
  onSubmit: (q: string) => void
  disabled: boolean
}

/** `guest@oracle:~$` prompt with ↑/↓ history over previous queries. */
export default function TerminalInput({ onSubmit, disabled }: Props) {
  const [value, setValue] = useState('')
  const [histIdx, setHistIdx] = useState<number | null>(null)
  const draft = useRef('')
  const history = useAppStore((s) => s.messages).filter((m) => m.role === 'user').map((m) => m.content)

  function submit() {
    const q = value.trim()
    if (!q || disabled) return
    onSubmit(q)
    setValue('')
    setHistIdx(null)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
    } else if (e.key === 'ArrowUp' && history.length > 0) {
      e.preventDefault()
      if (histIdx === null) draft.current = value
      const next = histIdx === null ? history.length - 1 : Math.max(histIdx - 1, 0)
      setHistIdx(next)
      setValue(history[next])
    } else if (e.key === 'ArrowDown' && histIdx !== null) {
      e.preventDefault()
      const next = histIdx + 1
      if (next >= history.length) {
        setHistIdx(null)
        setValue(draft.current)
      } else {
        setHistIdx(next)
        setValue(history[next])
      }
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="flex items-center gap-2 border-t border-term-line pt-3"
    >
      <label htmlFor="term-input" className="shrink-0 text-sm">
        <span className="text-term-amber">guest@oracle</span>
        <span className="text-term-dim">:~$</span>
      </label>
      <input
        id="term-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        autoComplete="off"
        spellCheck={false}
        placeholder={disabled ? 'processing…' : 'type a query, ↑ for history'}
        className="flex-1 min-w-0 bg-transparent border-0 text-sm text-term-bright placeholder:text-term-dim/70 caret-term-green focus:outline-none min-h-[44px]"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className="shrink-0 min-h-[40px] px-4 text-xs border border-term-amber text-term-amber hover:bg-term-amber hover:text-term-bg disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-term-amber term-focus"
      >
        {disabled ? 'BUSY' : 'EXECUTE'}
      </button>
    </form>
  )
}
