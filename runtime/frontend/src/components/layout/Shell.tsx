import Header from './Header'
import Sidebar from './Sidebar'
import BackgroundVideo from './BackgroundVideo'
import ChatWindow from '../chat/ChatWindow'
import { Suspense, lazy } from 'react'
import TerminalShell from '../terminal/TerminalShell'
import { useAppStore } from '../../store/appStore'
import { useStreaming } from '../../hooks/useStreaming'
import { useDeepLink } from '../../hooks/useDeepLink'

const GraphViewer = lazy(() => import('../graph/GraphViewer'))

export default function Shell() {
  const activeGraph = useAppStore((s) => s.activeGraph)
  const theme = useAppStore((s) => s.theme)
  const { sendQuery } = useStreaming()
  useDeepLink(sendQuery)

  if (theme === 'terminal') return <TerminalShell sendQuery={sendQuery} />

  return (
    <div className="flex flex-col h-full text-re-text">
      <BackgroundVideo />
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar onSelect={sendQuery} />
        <main className="flex flex-1 overflow-hidden">
          <ChatWindow />
          {activeGraph && (
            <aside className="w-96 border-l border-re-border flex flex-col overflow-hidden">
              <Suspense fallback={null}>
                <GraphViewer />
              </Suspense>
            </aside>
          )}
        </main>
      </div>
    </div>
  )
}
