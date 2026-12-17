import { Fragment, type ReactNode } from 'react'

// Minimal markdown for LLM answers: paragraphs, "- " / "1. " lists, **bold**,
// *italic*, `code` and [links](https://…). Builds React elements directly
// (no innerHTML), so model output can never inject markup.

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|#)[^)\s]+\))/g

const TONES = {
  terminal: { strong: 'text-term-bright font-semibold', accent: 'text-term-amber', em: 'text-term-bright', bullet: 'text-term-red', marker: 'marker:text-term-dim' },
  classic: { strong: 'text-white font-semibold', accent: 'text-re-red-bright', em: 'text-white', bullet: 'text-re-red-bright', marker: 'marker:text-re-muted' },
}
type Tone = keyof typeof TONES

function renderInline(text: string, key: string, tone: Tone): ReactNode[] {
  const t = TONES[tone]
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(INLINE)) {
    const tok = m[0]
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    const k = `${key}-${i++}`
    if (tok.startsWith('**')) {
      out.push(<strong key={k} className={t.strong}>{tok.slice(2, -2)}</strong>)
    } else if (tok.startsWith('`')) {
      out.push(<code key={k} className={t.accent}>{tok.slice(1, -1)}</code>)
    } else if (tok.startsWith('[')) {
      const label = tok.slice(1, tok.indexOf(']'))
      const href = tok.slice(tok.indexOf('(') + 1, -1)
      out.push(
        <a key={k} href={href} target={href.startsWith('#') ? undefined : '_blank'} rel="noopener noreferrer"
          className={`${t.accent} underline underline-offset-2 hover:opacity-80 term-focus`}>
          {label}
        </a>,
      )
    } else {
      out.push(<em key={k} className={t.em}>{tok.slice(1, -1)}</em>)
    }
    last = at + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export default function Markdown({ text, className = '', tone = 'terminal' }: { text: string; className?: string; tone?: Tone }) {
  const t = TONES[tone]
  const blocks = text.split(/\n{2,}/)
  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.flatMap((block, bi) => {
        // A block can mix a lead-in line ("**His look:**") with list items,
        // so split it into runs of list and non-list lines.
        const BULLET = /^\s*(-|\*|\d+\.)\s+/
        const runs: { list: boolean; lines: string[] }[] = []
        for (const line of block.split('\n')) {
          const list = BULLET.test(line)
          const last = runs[runs.length - 1]
          if (last && last.list === list) last.lines.push(line)
          else runs.push({ list, lines: [line] })
        }
        return runs.map((run, ri) => {
          const key = `${bi}-${ri}`
          if (run.list) {
            const ordered = /^\s*\d+\./.test(run.lines[0])
            const items = run.lines.map((l, li) => (
              <li key={li}>
                {!ordered && <span className={t.bullet} aria-hidden="true">› </span>}
                {renderInline(l.replace(BULLET, ''), `${key}-${li}`, tone)}
              </li>
            ))
            return ordered
              ? <ol key={key} className={`list-decimal pl-6 space-y-1 ${t.marker}`}>{items}</ol>
              : <ul key={key} className="pl-1 space-y-1">{items}</ul>
          }
          return (
            <p key={key} className="whitespace-pre-wrap">
              {run.lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 && '\n'}
                  {renderInline(l, `${key}-${li}`, tone)}
                </Fragment>
              ))}
            </p>
          )
        })
      })}
    </div>
  )
}
