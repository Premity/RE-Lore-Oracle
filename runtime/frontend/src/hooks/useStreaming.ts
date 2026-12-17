import { useCallback } from 'react'
import { streamQuery } from '../api'
import { useAppStore } from '../store/appStore'
import type { ChatMessage, StageEvent } from '../types'

/** Write the query into the URL hash so any answer can be linked to directly. */
function setQueryHash(query: string) {
  const hash = `#q=${encodeURIComponent(query)}`
  if (window.location.hash !== hash) history.replaceState(null, '', hash)
}

export function useStreaming() {
  const { addMessage, updateLastMessage, setStreaming, setActiveGraph, setSelectedNode } = useAppStore()

  const sendQuery = useCallback(async (query: string) => {
    if (useAppStore.getState().isStreaming) return
    setQueryHash(query)

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: query,
    }
    addMessage(userMsg)

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      stages: [],
      isStreaming: true,
    }
    addMessage(assistantMsg)
    setStreaming(true)

    try {
      for await (const event of streamQuery(query)) {
        if (event.stage && event.status) {
          const stage: StageEvent = {
            stage: event.stage,
            status: event.status,
            ms: event.ms,
            detail: event.detail,
          }
          const stages = [...(assistantMsg.stages ?? [])]
          const i = stages.findIndex((s) => s.stage === stage.stage)
          if (i >= 0) stages[i] = stage
          else stages.push(stage)
          assistantMsg.stages = stages
          updateLastMessage({ stages })
        }
        if (event.token) {
          assistantMsg.content += event.token
          updateLastMessage({ content: assistantMsg.content })
        }
        if (event.done) {
          updateLastMessage({
            content: event.answer ?? assistantMsg.content,
            sources: event.sources ?? [],
            images: event.images ?? [],
            graph: event.graph,
            trace: event.trace,
            suggestions: event.suggestions,
            isStreaming: false,
          })
          if (event.graph && event.graph.nodes.length > 0) {
            setSelectedNode(null)
            setActiveGraph(event.graph)
          }
        }
      }
    } catch {
      updateLastMessage({
        content: 'An error occurred. Please try again.',
        isStreaming: false,
      })
    } finally {
      // Guard against streams that end without a `done` event.
      updateLastMessage({ isStreaming: false })
      setStreaming(false)
    }
  }, [addMessage, updateLastMessage, setStreaming, setActiveGraph, setSelectedNode])

  return { sendQuery }
}
