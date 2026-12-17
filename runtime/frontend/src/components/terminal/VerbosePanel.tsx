import type { PipelineTrace, StageEvent } from '../../types'

/** `--verbose`: stage timings, the Cypher query and the full rerank table. */
export default function VerbosePanel({ stages, trace }: { stages: StageEvent[]; trace?: PipelineTrace }) {
  const total = stages.reduce((sum, s) => sum + (s.ms ?? 0), 0)

  return (
    <div className="border border-term-line bg-term-panel text-xs term-line-in">
      <section className="p-3 border-b border-term-line">
        <h4 className="text-term-amber mb-2">STAGE TIMINGS</h4>
        <table className="w-full tabular-nums">
          <tbody>
            {stages.map((s) => (
              <tr key={s.stage}>
                <td className="text-term-dim pr-4">{s.stage}</td>
                <td className="w-full">
                  <span
                    className="block h-1.5 bg-term-dim"
                    style={{ width: `${total ? Math.max(((s.ms ?? 0) / total) * 100, 1) : 0}%` }}
                    aria-hidden="true"
                  />
                </td>
                <td className="text-right pl-3 text-term-green">{s.ms ?? '—'}ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {trace?.cypher && (
        <section className="p-3 border-b border-term-line">
          <h4 className="text-term-amber mb-2">GRAPH QUERY · NEO4J</h4>
          <pre className="text-term-green whitespace-pre-wrap break-words leading-relaxed">{trace.cypher}</pre>
        </section>
      )}

      {trace?.rerank && trace.rerank.length > 0 && (
        <section className="p-3">
          <h4 className="text-term-amber mb-2">RERANK · CROSS-ENCODER (threshold 0.30)</h4>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-term-dim text-left">
                <th className="font-normal pr-3">score</th>
                <th className="font-normal pr-3">passage</th>
                <th className="font-normal text-right">kept</th>
              </tr>
            </thead>
            <tbody>
              {trace.rerank.map((r, i) => (
                <tr key={i} className={r.kept ? 'text-term-green' : 'text-term-line'}>
                  <td className="pr-3">{r.score.toFixed(2)}</td>
                  <td className="pr-3">{r.title} <span className="opacity-70">§{r.section}</span></td>
                  <td className="text-right">{r.kept ? '✓' : '✗'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
