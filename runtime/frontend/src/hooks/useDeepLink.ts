import { useEffect, useRef } from 'react'

/**
 * On first load, replay the query encoded in the URL hash (`#q=<query text>`),
 * so a specific answer can be shared as a link.
 */
export function useDeepLink(sendQuery: (q: string) => void) {
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current) return
    fired.current = true
    const match = window.location.hash.match(/^#q=(.+)$/)
    if (!match) return
    let query: string
    try {
      query = decodeURIComponent(match[1]).trim()
    } catch {
      return
    }
    if (query) sendQuery(query)
  }, [sendQuery])
}
