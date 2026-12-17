import type { ChatMessage as ChatMessageType } from '../../types'
import SourcePanel from './SourcePanel'
import ImageGallery from '../media/ImageGallery'
import PipelineTrace from './PipelineTrace'
import Markdown from '../terminal/Markdown'
import { useChat } from '../../hooks/useChat'

interface ChatMessageProps {
  message: ChatMessageType
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const isError = message.content.startsWith('An error occurred')
  const { sendQuery, isStreaming } = useChat()

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-2xl ${isUser ? 'ml-12' : 'mr-12'}`}>
        {isUser ? (
          <div className="bg-re-red px-4 py-2 rounded text-white text-sm font-mono">
            {message.content}
          </div>
        ) : (
          <div className="space-y-3">
            {message.stages && <PipelineTrace stages={message.stages} />}
            <div
              className={`px-4 py-3 rounded text-sm leading-relaxed border ${
                isError
                  ? 'bg-re-surface-2 border-red-900 text-red-400'
                  : 'bg-re-surface-2 border-re-border text-re-text'
              }`}
            >
              {message.content === '' && message.isStreaming ? (
                <span className="flex items-center gap-2 text-re-muted font-mono text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-re-red animate-pulse" />
                  Searching the archives...
                </span>
              ) : (
                <>
                  <Markdown text={message.content} tone="classic" />
                  {message.isStreaming && (
                    <span className="inline-block w-1.5 h-4 bg-re-red ml-0.5 animate-pulse" />
                  )}
                </>
              )}
            </div>
            {!message.isStreaming && message.sources && message.sources.length > 0 && (
              <SourcePanel sources={message.sources} />
            )}
            {!message.isStreaming && message.images && message.images.length > 0 && (
              <ImageGallery images={message.images} />
            )}
            {!message.isStreaming && message.suggestions && message.suggestions.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {message.suggestions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => sendQuery(s.query)}
                    disabled={isStreaming}
                    className="text-left text-xs font-mono px-3 py-2 rounded border border-re-border hover:border-re-red disabled:opacity-40"
                  >
                    {s.query}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}