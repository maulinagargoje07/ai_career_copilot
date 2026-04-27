import { useState, useEffect, useRef } from 'react'
import {
  Send, Loader2, Bot, User, Map, Trash2, Sparkles, MessageCircle
} from 'lucide-react'
import { sendMessage, getRoadmap } from '../services/api'

const SESSION_KEY = 'chatSessionId'
const HISTORY_KEY = 'chatHistory'

const STARTERS = [
  'How can I improve my resume for a backend developer role?',
  'What skills should I learn to become a full stack developer?',
  'How do I prepare for a system design interview?',
  'What are the salary expectations for a React developer in Bangalore?',
  'How do I negotiate a better offer from a startup?',
  'Can you help me write a strong LinkedIn summary?',
]

function Message({ role, content }) {
  const isUser = role === 'user'
  return (
    <div className={`flex gap-3 msg-in ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-gradient-to-br from-brand-500 to-brand-600 shadow-lg shadow-brand-500/20' : 'bg-white/[0.04] border border-white/[0.06]'
      }`}>
        {isUser ? <User size={13} className="text-white" /> : <Bot size={13} className="text-white/40" />}
      </div>
      <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
        isUser
          ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white rounded-tr-md shadow-lg shadow-brand-500/10'
          : 'bg-white/[0.03] text-white/60 rounded-tl-md border border-white/[0.06]'
      }`}>
        {content}
      </div>
    </div>
  )
}

export default function Chat() {
  const resumeId  = localStorage.getItem('resumeId')
  const [messages, setMessages] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch { return [] }
  })
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [roadmap, setRoadmap] = useState(null)
  const [rmLoad,  setRmLoad]  = useState(false)
  const sessionId = useRef(localStorage.getItem(SESSION_KEY) || (() => {
    const id = Math.random().toString(36).slice(2)
    localStorage.setItem(SESSION_KEY, id)
    return id
  })())
  const bottomRef = useRef()

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-60)))
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')
    const newMsgs = [...messages, { role: 'user', content: msg }]
    setMessages(newMsgs)
    setLoading(true)
    try {
      const r = await sendMessage({ message: msg, resumeId: resumeId || undefined, sessionId: sessionId.current })
      setMessages(prev => [...prev, { role: 'assistant', content: r.data.response }])
    } catch (e) {
      const err = e.response?.data?.error || 'Error: Is Ollama running? Try `ollama serve` in terminal.'
      setMessages(prev => [...prev, { role: 'assistant', content: err }])
    }
    setLoading(false)
  }

  const fetchRoadmap = async () => {
    if (!resumeId) return alert('Upload a resume first.')
    setRmLoad(true); setRoadmap(null)
    try {
      const r = await getRoadmap(resumeId); setRoadmap(r.data.roadmap)
    } catch (e) { setRoadmap('Error: ' + (e.response?.data?.error || e.message)) }
    setRmLoad(false)
  }

  const clearChat = () => {
    setMessages([]); setRoadmap(null)
    localStorage.removeItem(HISTORY_KEY)
    const id = Math.random().toString(36).slice(2)
    sessionId.current = id
    localStorage.setItem(SESSION_KEY, id)
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-120px)] lg:h-[calc(100vh-80px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-shrink-0 animate-fade-in-up">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-3">
            <Sparkles size={12} />
            AI Career Coach
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">AI Assistant</h1>
          <p className="text-white/25 text-xs mt-0.5 font-mono">
            {resumeId ? '✅ Resume context loaded' : '⚠️ Upload resume for personalised advice'}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchRoadmap} disabled={rmLoad}
            className="btn-ghost text-xs px-3.5 py-2.5 rounded-xl disabled:opacity-60">
            {rmLoad ? <Loader2 size={12} className="animate-spin" /> : <Map size={12} />}
            Roadmap
          </button>
          <button onClick={clearChat}
            className="btn-ghost text-xs px-3.5 py-2.5 rounded-xl text-white/25">
            <Trash2 size={12} /> Clear
          </button>
        </div>
      </div>

      {/* Roadmap panel */}
      {roadmap && (
        <div className="card p-5 mb-5 flex-shrink-0 max-h-64 overflow-y-auto animate-fade-in-up">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <Map size={13} className="text-cyan-400" />
            </div>
            <span className="font-bold text-white text-sm">6-Month Career Roadmap</span>
          </div>
          <pre className="whitespace-pre-wrap text-xs text-white/50 font-sans leading-relaxed">{roadmap}</pre>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4 min-h-0">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-6 animate-fade-in-up">
            <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-brand-500/10 to-mint-400/5 border border-brand-500/15 flex items-center justify-center p-4">
              <MessageCircle size={32} className="text-brand-400/60" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1.5">Your AI Career Copilot</h3>
              <p className="text-white/25 text-sm max-w-sm">Ask anything about your career, resume, skills, or job preparation</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {STARTERS.map(s => (
                <button key={s} onClick={() => send(s)}
                  className="group text-left px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-white/30 text-xs hover:border-brand-500/20 hover:text-white/50 hover:bg-white/[0.04] transition-all duration-200">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity mr-1">→</span>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => <Message key={i} {...m} />)}

        {loading && (
          <div className="flex gap-3 msg-in">
            <div className="w-8 h-8 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center flex-shrink-0">
              <Bot size={13} className="text-white/40" />
            </div>
            <div className="px-5 py-3.5 rounded-2xl rounded-tl-md bg-white/[0.03] border border-white/[0.06] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-400 pulse-dot" />
              <span className="w-2 h-2 rounded-full bg-brand-400 pulse-dot" style={{ animationDelay: '0.2s' }} />
              <span className="w-2 h-2 rounded-full bg-brand-400 pulse-dot" style={{ animationDelay: '0.4s' }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex-shrink-0 pt-4">
        <div className="flex gap-3">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
            placeholder="Ask about your career, resume, interview prep…"
            disabled={loading}
            className="flex-1 px-5 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white placeholder-white/20 focus:border-brand-500/30 transition-colors text-sm disabled:opacity-60"
          />
          <button onClick={() => send()} disabled={loading || !input.trim()}
            className="btn-primary px-5 py-3.5 rounded-xl disabled:opacity-40 flex-shrink-0">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
        <p className="text-[10px] text-white/15 mt-2.5 text-center font-mono">
          Powered by Ollama · Responses may take 20–60s
        </p>
      </div>
    </div>
  )
}
