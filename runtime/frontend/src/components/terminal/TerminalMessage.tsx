import { useState } from 'react'
import type { ChatMessage } from '../../types'
import BootLog from './BootLog'
import Markdown from './Markdown'
import SourceList from './SourceList'
import ImageFrames from './ImageFrames'
import VerbosePanel from './VerbosePanel'

const TYPE_FROM_PREFIX: Record<string, string> = {
  character: 'PERSON OF INTEREST',
  enemy: 'B.O.W. / HOSTILE',
  virus: 'BIOLOGICAL AGENT',
  organization: 'ORGANIZATION',
  location: 'LOCATION',
  game: 'INCIDENT RECORD',
  weapon: 'ARMAMENT',
}

/** Dossier header derived from the top-ranked source. */
function dossierHeader(msg: ChatMessage): { subject: string; cls: string } | null {
  const top = msg.sources?.[0]
  if (!top) return null
  const prefix = top.entity_id.split('-')[0]
  return { subject: top.title.toUpperCase(), cls: TYPE_FROM_PREFIX[prefix] ?? 'RECORD' }
}

interface Props {
  message: ChatMessage
  onAsk: (q: string) => void
  disabled: boolean
}

export function UserLine({ content }: { content: string }) {
  return (
    <p className="text-term-bright break-words term-line-in">
      <span className="text-term-amber">guest@oracle</span>
      <span className="text-term-dim">:~$</span> query <span className="text-term-green">"{content}"</span>
    </p>
  )
}

export default function TerminalMessage({ message, onAsk, disabled }: Props) {
  const [verbose, setVerbose] = useState(false)
  const stages = message.stages ?? []
  const isError = message.content.startsWith('An error occurred')
  const header = !message.isStreaming ? dossierHeader(message) : null
  const waiting = message.isStreaming && message.content === ''
  const fallback = !!message.suggestions?.length

  return (
    <div className="space-y-3">
      <BootLog stages={stages} />

      {waiting && stages.length === 0 && (
        <p className="text-xs text-term-amber">
          connecting to archive<span className="term-cursor" />
        </p>
      )}

      {isError ? (
        <p className="text-term-red">[FAIL] archive unreachable. {message.content}</p>
      ) : (
        message.content && (
          <article
            className={`border-l-2 pl-4 py-1 max-w-3xl text-[13.5px] leading-relaxed text-[#d8ffd9] ${
              fallback ? 'border-term-amber' : 'border-term-red'
            }`}
          >
            {header && (
              <header className="mb-3 text-xs tracking-wide">
                <p><span className="text-term-dim">SUBJECT:</span> <span className="text-term-bright">{header.subject}</span></p>
                <p><span className="text-term-dim">CLASS:</span> <span className="text-term-bright">{header.cls}</span></p>
              </header>
            )}
            <Markdown text={message.content} />
            {message.isStreaming && <span className="term-cursor" aria-hidden="true" />}
          </article>
        )
      )}

      {!message.isStreaming && (
        <>
          {fallback && (
            <ul className="space-y-1 text-sm">
              {message.suggestions!.map((s, i) => (
                <li key={s.id}>
                  <button
                    onClick={() => onAsk(s.query)}
                    disabled={disabled}
                    className="text-left text-term-green hover:text-term-bright hover:bg-term-panel px-1 disabled:opacity-40 term-focus"
                  >
                    <span className="text-term-amber">[{String(i + 1).padStart(2, '0')}]</span> {s.query}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {message.images && <ImageFrames images={message.images} />}
          {message.sources && <SourceList sources={message.sources} />}
          {stages.length > 0 && !fallback && (
            <div>
              <button
                onClick={() => setVerbose((v) => !v)}
                aria-expanded={verbose}
                className="text-xs text-term-dim hover:text-term-amber term-focus"
              >
                $ oracle --verbose {verbose ? '[on]' : '[off]'}
              </button>
              {verbose && <div className="mt-2"><VerbosePanel stages={stages} trace={message.trace} /></div>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
