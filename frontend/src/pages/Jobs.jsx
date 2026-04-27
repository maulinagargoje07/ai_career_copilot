import { useState, useEffect } from 'react'
import {
  Search, MapPin, Briefcase, Clock, DollarSign,
  Loader2, ChevronDown, ChevronUp, Zap, BookOpen, X,
  ExternalLink, Sparkles, Filter, ArrowUpRight
} from 'lucide-react'
import { listJobs, runMatch, getMatches, explainMatch, getInterview } from '../services/api'

function ScorePill({ score }) {
  const style = score >= 70
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    : score >= 50
    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    : 'bg-red-500/10 text-red-400 border-red-500/20'
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono border ${style}`}>
      {score}%
    </span>
  )
}

function Modal({ title, content, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="card max-w-2xl w-full max-h-[80vh] flex flex-col border-white/[0.08] animate-fade-in-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <Sparkles size={14} className="text-brand-400" />
            </div>
            <h3 className="font-bold text-white text-sm">{title}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-white/30 hover:text-white hover:bg-white/[0.06] transition-all">
            <X size={14} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          {content
            ? <pre className="whitespace-pre-wrap text-sm text-white/60 font-sans leading-relaxed">{content}</pre>
            : <div className="flex items-center gap-2.5 text-white/40 py-8 justify-center">
                <Loader2 size={16} className="animate-spin text-brand-400" /> AI is generating…
              </div>
          }
        </div>
      </div>
    </div>
  )
}

export default function Jobs() {
  const resumeId        = localStorage.getItem('resumeId')
  const [jobs,     setJobs]     = useState([])
  const [scores,   setScores]   = useState({})   // jobId → score data
  const [search,   setSearch]   = useState('')
  const [loading,  setLoading]  = useState(true)
  const [matching, setMatching] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [modal,    setModal]    = useState(null)  // { title, content }
  const [modalLoad,setModalLoad]= useState(false)

  useEffect(() => {
    loadJobs()
    if (resumeId) loadSavedMatches()
  }, [resumeId])

  const loadJobs = async (q = '') => {
    setLoading(true)
    try {
      const r = await listJobs(q ? { search: q } : {})
      setJobs(r.data)
    } catch {}
    setLoading(false)
  }

  const loadSavedMatches = async () => {
    try {
      const r = await getMatches(resumeId)
      const map = {}
      r.data.forEach(m => { map[m.job_id] = m })
      setScores(map)
    } catch {}
  }

  const handleRunMatch = async () => {
    if (!resumeId) return alert('Please upload a resume first.')
    setMatching(true)
    try {
      const r = await runMatch(resumeId)
      const map = {}
      r.data.matches.forEach(m => { map[m.job.id] = { ...m.scores, ...m, match_score: m.scores.overall } })
      setScores(map)
      await loadJobs(search) // Fetch updated jobs including newly scraped ones
    } catch (e) { alert(e.response?.data?.error || 'Match failed') }
    setMatching(false)
  }

  const handleExplain = async (job) => {
    if (!resumeId) return alert('Upload a resume first.')
    setModal({ title: `AI Analysis: ${job.title} @ ${job.company}`, content: null })
    setModalLoad(true)
    try {
      const r = await explainMatch(resumeId, job.id)
      setModal(prev => ({ ...prev, content: r.data.explanation }))
    } catch (e) {
      setModal(prev => ({ ...prev, content: 'Error: ' + (e.response?.data?.error || e.message) }))
    }
    setModalLoad(false)
  }

  const handleInterview = async (job) => {
    setModal({ title: `Interview Prep: ${job.title}`, content: null })
    setModalLoad(true)
    try {
      const r = await getInterview(job.id)
      setModal(prev => ({ ...prev, content: r.data.questions }))
    } catch (e) {
      setModal(prev => ({ ...prev, content: 'Error: ' + (e.response?.data?.error || e.message) }))
    }
    setModalLoad(false)
  }

  const filtered = jobs.filter(j =>
    !search ||
    j.title.toLowerCase().includes(search.toLowerCase()) ||
    j.company.toLowerCase().includes(search.toLowerCase()) ||
    j.location.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-4xl mx-auto">
      {modal && <Modal title={modal.title} content={modal.content} onClose={() => setModal(null)} />}

      {/* Hero */}
      <div className="flex items-start justify-between mb-8 flex-wrap gap-4 animate-fade-in-up">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-4">
            <Sparkles size={12} />
            Smart Job Matching
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Job Matches</h1>
          <p className="text-white/35 mt-1">{jobs.length} positions available</p>
        </div>
        <button onClick={handleRunMatch} disabled={matching || !resumeId}
          className="btn-primary px-6 py-3 rounded-xl text-sm disabled:opacity-50 mt-2">
          {matching ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
          {matching ? 'Scraping & Matching…' : 'Run AI Match'}
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
        <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by title, company, or location…"
          className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-white placeholder-white/20 focus:border-brand-500/30 transition-colors text-sm"
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-brand-400 mb-3" />
          <p className="text-xs text-white/25">Loading jobs...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in-up">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-center mb-5">
            <Briefcase size={24} className="text-white/10" />
          </div>
          <p className="text-white/30 text-sm mb-1">No jobs found</p>
          <p className="text-white/15 text-xs">Click "Run AI Match" to scrape and discover jobs</p>
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {filtered.map(job => {
            const match = scores[job.id]
            const ms    = match?.match_score ?? match?.overall ?? null
            const open  = expanded === job.id

            return (
              <div key={job.id} className="card overflow-hidden group hover:border-white/[0.1] transition-all duration-300">
                {/* Header */}
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-bold text-white text-[15px] group-hover:text-brand-300 transition-colors">{job.title}</h3>
                        {ms !== null && <ScorePill score={ms} />}
                      </div>
                      <p className="text-brand-400/80 text-sm mt-1 font-medium">{job.company}</p>
                      <div className="flex flex-wrap gap-3 mt-2.5 text-xs text-white/25">
                        <span className="flex items-center gap-1"><MapPin size={11} />{job.location}</span>
                        <span className="flex items-center gap-1"><Briefcase size={11} />{job.job_type}</span>
                        <span className="flex items-center gap-1"><Clock size={11} />{job.experience_years}+ yrs</span>
                        {job.salary_range && <span className="flex items-center gap-1"><DollarSign size={11} />{job.salary_range}</span>}
                        {job.source && (
                          <span className="flex items-center gap-1 ml-auto font-medium text-white/40 bg-white/[0.04] px-2.5 py-0.5 rounded-full text-[10px]">
                            {job.source}
                          </span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => setExpanded(open ? null : job.id)}
                      className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-white/20 hover:text-white/50 hover:bg-white/[0.06] flex-shrink-0 transition-all mt-1">
                      {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>

                  {/* Skills preview */}
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {job.required_skills.slice(0, 6).map(s => (
                      <span key={s} className="skill-tag bg-white/[0.03] text-white/30 border-white/[0.06] text-[11px]">{s}</span>
                    ))}
                    {job.required_skills.length > 6 && (
                      <span className="skill-tag bg-white/[0.02] text-white/15 border-white/[0.04] text-[11px]">+{job.required_skills.length - 6}</span>
                    )}
                  </div>

                  {/* Action buttons (Always Visible) */}
                  <div className="flex gap-2.5 mt-5 flex-wrap">
                    <button onClick={() => handleExplain(job)}
                      className="btn-ghost text-xs px-4 py-2.5 rounded-xl">
                      <Zap size={13} /> AI Analysis
                    </button>
                    <button onClick={() => handleInterview(job)}
                      className="btn-ghost text-xs px-4 py-2.5 rounded-xl">
                      <BookOpen size={13} /> Interview Prep
                    </button>
                    <a
                      href={job.url || `https://www.google.com/search?q=${encodeURIComponent(job.title + ' ' + job.company + ' careers')}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold ml-auto transition-all duration-300 ${
                        job.url
                          ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:scale-[1.02]'
                          : 'bg-white/[0.06] text-white/50 border border-white/[0.08] hover:bg-white/[0.1]'
                      }`}
                    >
                      {job.url ? <><ExternalLink size={12} /> Apply Now</> : <><Search size={12} /> Search Job</>}
                    </a>
                  </div>
                </div>

                {/* Expanded */}
                {open && (
                  <div className="border-t border-white/[0.04] p-6 space-y-5 bg-white/[0.01] animate-fade-in">
                    {/* Score breakdown */}
                    {match && (
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Skills',      val: match.skill_overlap ?? match.skillScore ?? match.scores?.skills },
                          { label: 'Experience',  val: match.experience_score ?? match.experienceScore ?? match.scores?.experience },
                          { label: 'Semantic',    val: match.semantic_score ?? match.semanticScore ?? match.scores?.semantic },
                        ].map(({ label, val }) => val !== undefined && (
                          <div key={label} className="text-center p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                            <p className="text-[10px] text-white/25 uppercase tracking-wider font-semibold mb-1.5">{label}</p>
                            <p className="text-2xl font-extrabold font-mono text-white">{Math.round(val)}<span className="text-sm text-white/20">%</span></p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Matched/missing skills */}
                    {match?.matched_skills && (
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] text-white/25 uppercase tracking-wider font-semibold mb-2.5">✅ You Have</p>
                          <div className="flex flex-wrap gap-1.5">
                            {JSON.parse(match.matched_skills || '[]').map(s => (
                              <span key={s} className="skill-tag bg-emerald-500/[0.06] text-emerald-400 border-emerald-500/15">{s}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] text-white/25 uppercase tracking-wider font-semibold mb-2.5">❌ Missing</p>
                          <div className="flex flex-wrap gap-1.5">
                            {JSON.parse(match.missing_skills || '[]').map(s => (
                              <span key={s} className="skill-tag bg-red-500/[0.06] text-red-400 border-red-500/15">{s}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="text-sm text-white/30 leading-relaxed">{job.description}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
