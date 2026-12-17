// Keyword matcher that maps free-text input onto the closest stored demo query.
// Deliberately simple and dependency-free: normalised token overlap, with
// curated entity keywords/aliases weighted above incidental query words.

export interface DemoIndexEntry {
  id: string
  query: string
  /** Short label for the query list, e.g. "NEMESIS / TYRANT". */
  label: string
  /** Entity names, aliases and topic words. Weighted highest. */
  keywords: string[]
}

export interface MatchResult {
  entry: DemoIndexEntry
  score: number
}

const STOPWORDS = new Set([
  'a', 'about', 'all', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'between',
  'by', 'can', 'did', 'do', 'does', 'for', 'from', 'game', 'games', 'get',
  'had', 'has', 'have', 'how', 'i', 'in', 'into', 'is', 'it', 'its', 'me',
  'of', 'on', 'or', 'resident', 'evil', 're', 'show', 'tell', 'that', 'the',
  'their', 'them', 'there', 'this', 'to', 'up', 'was', 'were', 'what', 'when',
  'where', 'which', 'who', 'whom', 'why', 'with', 'you', 'your',
  // generic request verbs that carry no topic signal
  'describe', 'explain', 'give', 'know', 'list', 'made', 'make', 'more', 'please',
])

const KEYWORD_WEIGHT = 1.0
const QUERY_WORD_WEIGHT = 0.6
/** Minimum normalised score to treat input as a match for a stored query. */
export const MATCH_THRESHOLD = 0.45

function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/α/g, 'alpha')
    .replace(/[̀-ͯ]/g, '')
    .replace(/(\w)\.(?=\w)/g, '$1') // s.t.a.r.s -> stars, b.o.w -> bow
    .replace(/[^a-z0-9\s-]/g, ' ')
}

function stem(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y'
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1)
  return token
}

export function tokenize(text: string): string[] {
  const out: string[] = []
  for (const raw of normalise(text).split(/\s+/)) {
    if (!raw) continue
    // Index hyphenated names both whole and split: "t-virus" -> t-virus, t, virus
    const parts = raw.includes('-') ? [raw, ...raw.split('-')] : [raw]
    for (const p of parts) {
      if (!p || STOPWORDS.has(p)) continue
      // Single letters stay: they distinguish "g virus" from "t virus".
      out.push(stem(p))
    }
  }
  return out
}

function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true
  // Tolerate prefixes for longer words ("umbrellas" vs "umbrella", "wesker's")
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  if (short.length >= 4) return long.startsWith(short)
  return false
}

interface PreparedEntry {
  entry: DemoIndexEntry
  terms: Map<string, number>
  /** Tokens of the first keyword: the entry's main subject, used to break ties. */
  primary: Set<string>
  normalisedQuery: string
}

export function prepareIndex(entries: DemoIndexEntry[]): PreparedEntry[] {
  return entries.map((entry) => {
    const terms = new Map<string, number>()
    for (const t of tokenize(entry.query)) terms.set(t, Math.max(terms.get(t) ?? 0, QUERY_WORD_WEIGHT))
    for (const k of entry.keywords) {
      for (const t of tokenize(k)) terms.set(t, KEYWORD_WEIGHT)
    }
    return { entry, terms, primary: new Set(tokenize(entry.keywords[0] ?? '')), normalisedQuery: normalise(entry.query).replace(/\s+/g, ' ').trim() }
  })
}

export function rankMatches(input: string, index: PreparedEntry[]): MatchResult[] {
  const normalisedInput = normalise(input).replace(/\s+/g, ' ').trim()
  const qTokens = [...new Set(tokenize(input))]

  return index
    .map(({ entry, terms, primary, normalisedQuery }) => {
      if (normalisedInput === normalisedQuery) return { entry, score: 1 }
      if (qTokens.length === 0) return { entry, score: 0 }

      let total = 0
      let matched = 0
      let keywordHit = false
      for (const q of qTokens) {
        let best = 0
        for (const [term, weight] of terms) {
          if (weight > best && tokensMatch(q, term)) best = weight
        }
        if (best === KEYWORD_WEIGHT) keywordHit = true
        if (best > 0) matched++
        total += best
      }
      // Normalise by input length, but don't punish short inputs like "nemesis".
      let score = total / Math.max(qTokens.length, 2)
      score = keywordHit ? Math.min(score * 1.25, 0.99) : score * 0.5
      // Mostly-unrelated input that merely mentions an entity ("best pizza in
      // raccoon city") shouldn't trigger a full stored answer.
      const coverage = matched / qTokens.length
      if (coverage < 0.6) score *= 0.6
      // "jill" should prefer Jill's own record over one that merely mentions her.
      if (qTokens.some((q) => primary.has(q))) score = Math.min(score + 0.05, 0.99)
      return { entry, score }
    })
    .sort((a, b) => b.score - a.score)
}
