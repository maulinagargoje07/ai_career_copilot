import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3, TrendingUp, Star, Loader2,
  Lightbulb, MapPin, Upload, Sparkles, Award, Clock, Brain, ArrowUpRight
} from 'lucide-react'
import { getResume, getImprovements, getMatches, runMatch } from '../services/api'

function ScoreBar({ label, score, gradient = 'from-brand-500 to-brand-400' }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-2">
        <span className="text-white/40 text-xs">{label}</span>
        <span className="text-white font-semibold font-mono text-xs">{score}%</span>
      </div>
      <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
        <div className={`h-full bg-gradient-to-r ${gradient} rounded-full transition-all duration-1000 ease-out`}
          style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const navigate   = useNavigate()
  const resumeId   = localStorage.getItem('resumeId')
  const [resume,   setResume]   = useState(null)
  const [tips,     setTips]     = useState(null)
  const [matches,  setMatches]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [tipLoad,  setTipLoad]  = useState(false)
  const [matchRun, setMatchRun] = useState(false)

  useEffect(() => {
    if (!resumeId) { setLoading(false); return }
    Promise.all([
      getResume(resumeId).then(r => setResume(r.data)).catch(() => {}),
      getMatches(resumeId).then(r => setMatches(r.data)).catch(() => {})
    ]).finally(() => setLoading(false))
  }, [resumeId])

  const fetchTips = async () => {
    if (!resumeId) return
    setTipLoad(true)
    try {
      const r = await getImprovements(resumeId); setTips(r.data.suggestions)
    } catch { setTips('Could not fetch tips. Is Ollama running?') }
    setTipLoad(false)
  }

  const handleRunMatch = async () => {
    if (!resumeId) return
    setMatchRun(true)
    try {
      const r = await runMatch(resumeId)
      setMatches(r.data.matches.slice(0, 5))
    } catch {}
    setMatchRun(false)
  }

  if (!resumeId) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in-up">
      <div className="w-20 h-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mb-6 animate-float">
        <Upload size={32} className="text-white/15" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">No resume uploaded yet</h2>
      <p className="text-white/30 mb-8 max-w-sm">Upload your resume to unlock your personalised career dashboard</p>
      <button onClick={() => navigate('/upload')}
        className="btn-primary px-8 py-3.5 rounded-xl text-sm">
        <Upload size={16} /> Upload Resume
      </button>
    </div>
  )

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={28} className="animate-spin text-brand-400" />
        <p className="text-xs text-white/25">Loading your dashboard...</p>
      </div>
    </div>
  )

  const p       = resume?.parsed_data || {}
  const skills  = resume?.skills      || []
  const ats     = resume?.ats_score   || 0
  const expYrs  = p.experience_years  || 0

  const atsColor  = ats >= 70 ? 'text-emerald-400' : ats >= 45 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Hero */}
      <div className="animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-4">
          <Sparkles size={12} />
          Career Intelligence
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight">Dashboard</h1>
        <p className="text-white/35 mt-1 text-lg">Your career intelligence overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        {[
          { label: 'ATS Score',     val: `${ats}`, unit: '/100', color: atsColor, icon: Award, iconColor: 'text-emerald-400', iconBg: 'bg-emerald-500/10' },
          { label: 'Skills Found',  val: `${skills.length}`, unit: '', color: 'text-cyan-400', icon: Star, iconColor: 'text-cyan-400', iconBg: 'bg-cyan-500/10' },
          { label: 'Experience',    val: `${expYrs}`, unit: ' yrs', color: 'text-violet-400', icon: Clock, iconColor: 'text-violet-400', iconBg: 'bg-violet-500/10' },
          { label: 'Top Match',     val: matches[0] ? `${matches[0].match_score || matches[0].scores?.overall || 0}` : '—', unit: '%', color: 'text-amber-400', icon: TrendingUp, iconColor: 'text-amber-400', iconBg: 'bg-amber-500/10' },
        ].map(({ label, val, unit, color, icon: Icon, iconColor, iconBg }) => (
          <div key={label} className="card p-5 group hover:scale-[1.02] transition-transform duration-300">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] text-white/25 uppercase tracking-wider font-semibold">{label}</p>
              <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center`}>
                <Icon size={14} className={iconColor} />
              </div>
            </div>
            <p className={`text-3xl font-extrabold font-mono ${color}`}>
              {val}<span className="text-base text-white/15 ml-0.5">{unit}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Profile Overview + Summary */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Professional Summary */}
        <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <Sparkles size={14} className="text-brand-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">Professional Summary</h2>
          </div>
          {p.summary ? (
            <p className="text-sm text-white/50 leading-relaxed">{p.summary}</p>
          ) : (
            <p className="text-sm text-white/20 italic">No summary found in resume. Add a "Professional Summary" section to your resume for best results.</p>
          )}
        </div>

        {/* Profile Details */}
        <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.12s' }}>
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <Award size={14} className="text-cyan-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">Profile Overview</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Name', val: p.name },
              { label: 'Email', val: p.email },
              { label: 'Phone', val: p.phone },
              { label: 'Education', val: p.education?.[0] ? `${p.education[0].degree}${p.education[0].institution ? ' — ' + p.education[0].institution : ''}${p.education[0].year ? ' (' + p.education[0].year + ')' : ''}` : null },
              { label: 'LinkedIn', val: p.linkedin, link: true },
              { label: 'GitHub', val: p.github, link: true },
            ].filter(item => item.val).map(({ label, val, link }) => (
              <div key={label} className="flex items-start gap-3">
                <span className="text-[10px] text-white/20 uppercase tracking-wider font-semibold w-16 flex-shrink-0 pt-0.5">{label}</span>
                {link ? (
                  <a href={val} target="_blank" rel="noreferrer" className="text-sm text-brand-400 hover:text-brand-300 transition-colors truncate">{val}</a>
                ) : (
                  <span className="text-sm text-white/60 truncate">{val}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* ATS breakdown */}
        <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <BarChart3 size={14} className="text-brand-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">ATS Score Breakdown</h2>
          </div>
          <div className="space-y-5">
            <ScoreBar label="Overall ATS Score" score={ats} gradient={ats >= 70 ? 'from-emerald-500 to-emerald-400' : ats >= 45 ? 'from-amber-500 to-amber-400' : 'from-red-500 to-red-400'} />
            <ScoreBar label="Section Completeness"
              score={Math.min(100, [p.experience, p.education, p.skills, p.summary].filter(Boolean).length * 25)}
              gradient="from-cyan-500 to-cyan-400" />
            <ScoreBar label="Skill Density"
              score={Math.min(100, skills.length * 4)}
              gradient="from-violet-500 to-violet-400" />
            <ScoreBar label="Contact Information"
              score={[p.email, p.phone, p.linkedin, p.github].filter(Boolean).length * 25}
              gradient="from-emerald-500 to-mint-400" />
          </div>
        </div>

        {/* Skills */}
        <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Star size={14} className="text-amber-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">Detected Skills <span className="text-white/20 font-normal text-xs ml-1">({skills.length})</span></h2>
          </div>
          {skills.length === 0 ? (
            <p className="text-white/25 text-sm">No skills detected. Ensure your resume has a clear skills section.</p>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-52 overflow-y-auto">
              {skills.map(s => (
                <span key={s} className="skill-tag bg-brand-500/[0.06] text-brand-300 border-brand-500/15">{s}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Experience timeline */}
      {p.experience?.length > 0 && (
        <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp size={14} className="text-emerald-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">Work Experience</h2>
          </div>
          <div className="relative pl-8 space-y-6">
            <div className="absolute left-3 top-1 bottom-1 w-px bg-gradient-to-b from-brand-500/40 via-brand-500/10 to-transparent" />
            {p.experience.map((exp, i) => (
              <div key={i} className="relative group">
                <div className="absolute -left-5 top-1.5 w-3 h-3 rounded-full border-2 border-brand-500 bg-surface-0 group-hover:bg-brand-500/20 transition-colors" />
                <div className="text-sm font-semibold text-white">{exp.title}</div>
                <div className="text-sm text-brand-400 font-medium">{exp.company}</div>
                <div className="text-xs text-white/25 mt-0.5 font-mono">{exp.duration}</div>
                {exp.description && (
                  <p className="text-xs text-white/30 mt-1.5 line-clamp-2 leading-relaxed">{exp.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top job matches */}
      <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <MapPin size={14} className="text-cyan-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">Top Job Matches</h2>
          </div>
          <button onClick={handleRunMatch} disabled={matchRun}
            className="btn-ghost text-xs px-4 py-2 rounded-xl disabled:opacity-60">
            {matchRun ? <Loader2 size={12} className="animate-spin" /> : <Brain size={12} />}
            {matchRun ? 'Running…' : 'Run Match'}
          </button>
        </div>

        {matches.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-14 h-14 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-center mx-auto mb-4">
              <MapPin size={20} className="text-white/10" />
            </div>
            <p className="text-white/25 text-sm mb-1">No matches yet</p>
            <p className="text-white/15 text-xs">Click "Run Match" to find your best job fits</p>
          </div>
        ) : (
          <div className="space-y-2">
            {matches.slice(0, 5).map((m, i) => {
              const score = m.match_score ?? m.scores?.overall ?? 0
              const barColor = score >= 70 ? 'from-emerald-500 to-emerald-400' : score >= 50 ? 'from-amber-500 to-amber-400' : 'from-red-500 to-red-400'
              const textColor = score >= 70 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400'
              return (
                <div key={i} className="group flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.03] hover:border-white/[0.08] transition-all duration-300 cursor-pointer"
                  onClick={() => navigate('/jobs')}>
                  <div className="font-mono font-bold w-14 flex-shrink-0 text-right">
                    <span className={`text-xl ${textColor}`}>{Math.round(score)}</span>
                    <span className="text-xs text-white/20">%</span>
                  </div>
                  <div className="w-px h-8 bg-white/[0.06]" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white text-sm truncate group-hover:text-brand-300 transition-colors">{m.title}</p>
                    <p className="text-xs text-white/25">{m.company} · {m.location}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="w-20 h-1.5 bg-white/[0.04] rounded-full overflow-hidden hidden sm:block">
                      <div className={`h-full bg-gradient-to-r ${barColor} rounded-full`} style={{ width: `${score}%` }} />
                    </div>
                    <ArrowUpRight size={14} className="text-white/10 group-hover:text-brand-400 transition-colors" />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* AI Improvement Tips */}
      <div className="card p-6 animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Lightbulb size={14} className="text-amber-400" />
            </div>
            <h2 className="font-bold text-white text-[15px]">AI Resume Tips</h2>
          </div>
          {!tips && (
            <button onClick={fetchTips} disabled={tipLoad}
              className="btn-ghost text-xs px-4 py-2 rounded-xl disabled:opacity-60">
              {tipLoad ? <><Loader2 size={12} className="animate-spin" /> Analysing…</> : <><Sparkles size={12} /> Get Tips</>}
            </button>
          )}
        </div>

        {!tips && !tipLoad && (
          <div className="text-center py-10">
            <div className="w-14 h-14 rounded-xl bg-amber-500/[0.05] border border-amber-500/10 flex items-center justify-center mx-auto mb-4">
              <Lightbulb size={20} className="text-amber-400/30" />
            </div>
            <p className="text-white/25 text-sm mb-1">Unlock AI-powered insights</p>
            <p className="text-white/15 text-xs">Get personalised suggestions to improve your resume</p>
          </div>
        )}
        {tipLoad && (
          <div className="flex items-center gap-2.5 text-white/40 text-sm py-6 justify-center">
            <Loader2 size={16} className="animate-spin text-brand-400" /> AI is reviewing your resume…
          </div>
        )}
        {tips && (
          <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <pre className="whitespace-pre-wrap text-sm text-white/60 font-sans leading-relaxed">{tips}</pre>
          </div>
        )}
      </div>
    </div>
  )
}
