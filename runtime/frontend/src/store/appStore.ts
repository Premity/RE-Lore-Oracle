import { create } from 'zustand'
import type { ChatMessage, GraphPayload, Theme } from '../types'

const THEME_KEY = 're-lore-theme'

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'classic' || saved === 'terminal') return saved
  } catch {
    // storage unavailable (private mode) — fall through to default
  }
  return 'terminal'
}

interface AppState {
  messages: ChatMessage[]
  isStreaming: boolean
  activeGraph: GraphPayload | null
  selectedNode: string | null
  theme: Theme

  addMessage: (msg: ChatMessage) => void
  updateLastMessage: (patch: Partial<ChatMessage>) => void
  setStreaming: (v: boolean) => void
  setActiveGraph: (g: GraphPayload | null) => void
  setSelectedNode: (id: string | null) => void
  clearMessages: () => void
  setTheme: (t: Theme) => void
  toggleTheme: () => void
}

export const useAppStore = create<AppState>((set, get) => ({
  messages: [],
  isStreaming: false,
  activeGraph: null,
  selectedNode: null,
  theme: initialTheme(),

  addMessage: (msg) =>
    set((s) => ({ messages: [...s.messages, msg] })),

  updateLastMessage: (patch) =>
    set((s) => {
      const msgs = [...s.messages]
      if (msgs.length === 0) return s
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...patch }
      return { messages: msgs }
    }),

  setStreaming: (v) => set({ isStreaming: v }),
  setActiveGraph: (g) => set({ activeGraph: g }),
  setSelectedNode: (id) => set({ selectedNode: id }),
  clearMessages: () => set({ messages: [] }),

  setTheme: (t) => {
    try {
      localStorage.setItem(THEME_KEY, t)
    } catch {
      // ignore
    }
    set({ theme: t })
  },
  toggleTheme: () => get().setTheme(get().theme === 'terminal' ? 'classic' : 'terminal'),
}))
