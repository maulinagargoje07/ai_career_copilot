import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, FileText, CheckCircle2, AlertCircle, Loader2, Brain, ArrowRight, Sparkles, Shield, Zap, Target } from 'lucide-react'
import { uploadResume } from '../services/api'

export default function Upload() {
  const [drag, setDrag]       = useState(false)
  const [file, setFile]       = useState(null)
  const [status, setStatus]   = useState('idle') // idle | uploading | success | error
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState('')
  const inputRef              = useRef()
  const navigate              = useNavigate()

  const handleFile = useCallback(f => {
    if (!f) return
    const ok = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword']
    if (!ok.includes(f.type)) { setError('Only PDF or DOCX files are supported.'); return }
    if (f.size > 10 * 1024 * 1024) { setError('File must be under 10 MB.'); return }
    setFile(f); setError(''); setStatus('idle')
  }, [])

  const onDrop = useCallback(e => {
    e.preventDefault(); setDrag(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const handleUpload = async () => {
    if (!file) return
    setStatus('uploading'); setError('')
    try {
      const fd = new FormData(); fd.append('resume', file)
      const { data } = await uploadResume(fd)
      setResult(data); setStatus('success')
      localStorage.setItem('resumeId', data.resumeId)
      localStorage.setItem('resumeData', JSON.stringify(data.data))
    } catch (err) {
      setStatus('error')
      setError(err.response?.data?.error || err.message || 'Upload failed')
    }
  }

  const ats = result?.data?.atsScore || 0
  const atsColor = ats >= 70 ? 'text-emerald-400' : ats >= 45 ? 'text-amber-400' : 'text-red-400'
  const atsStroke = ats >= 70 ? '#34d399' : ats >= 45 ? '#fbbf24' : '#f87171'
  const atsLabel = ats >= 70 ? 'Excellent — Ready to apply!' : ats >= 45 ? 'Good — Some improvements needed' : 'Needs Work — Let\'s improve it'

  return (
    <div className="max-w-3xl mx-auto">
      {/* Hero header */}
      <div className="mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-4">
          <Sparkles size={12} />
          AI-Powered Resume Analysis
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight">
          Upload Your Resume
        </h1>
        <p className="text-white/40 mt-2 text-lg">Get instant ATS scoring, skill extraction, and career insights.</p>
      </div>

      {/* Feature badges */}
      {status !== 'success' && (
        <div className="grid grid-cols-3 gap-3 mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          {[
            { icon: Shield, label: 'ATS Score', desc: 'Compatibility check' },
            { icon: Zap, label: 'Skill Extract', desc: 'Auto-detection' },
            { icon: Target, label: 'Smart Match', desc: 'Job recommendations' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
              <div className="w-9 h-9 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                <Icon size={15} className="text-brand-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">{label}</p>
                <p className="text-[10px] text-white/30">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      {status !== 'success' && (
        <div
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`card glow-border p-16 text-center cursor-pointer transition-all duration-400 animate-fade-in-up ${
            drag ? 'border-brand-500/40 bg-brand-500/[0.03]' : ''
          }`}
          style={{ animationDelay: '0.15s' }}
        >
          <input ref={inputRef} type="file" accept=".pdf,.doc,.docx" className="hidden"
            onChange={e => handleFile(e.target.files[0])} />

          <div className={`w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center transition-all duration-300 ${
            drag ? 'bg-brand-500/20 scale-110' : 'bg-white/[0.03] border border-white/[0.06]'
          }`}>
            <UploadIcon size={32} className={`transition-colors duration-300 ${drag ? 'text-brand-400' : 'text-white/20'}`} />
          </div>

          {file ? (
            <div>
              <div className="flex items-center justify-center gap-2.5 mb-2">
                <FileText size={18} className="text-brand-400" />
                <span className="font-semibold text-white">{file.name}</span>
              </div>
              <p className="text-sm text-white/30 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <div>
              <p className="text-xl font-semibold text-white/80 mb-2">Drop your resume here</p>
              <p className="text-sm text-white/25">or click to browse · PDF or DOCX · Max 10 MB</p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-5 flex items-center gap-2.5 p-4 rounded-xl bg-red-500/[0.06] border border-red-500/20 text-red-400 text-sm animate-fade-in-up">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {file && status !== 'success' && (
        <button
          onClick={handleUpload}
          disabled={status === 'uploading'}
          className="mt-6 w-full btn-primary py-4 rounded-xl text-[15px] disabled:opacity-60 animate-fade-in-up"
        >
          {status === 'uploading'
            ? <><Loader2 size={18} className="animate-spin" /> Analysing with AI…</>
            : <><Brain size={18} /> Analyse Resume</>
          }
        </button>
      )}

      {/* Success state */}
      {status === 'success' && result && (
        <div className="space-y-6 stagger">
          {/* ATS Score Hero */}
          <div className="card p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 size={16} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Resume Analysed Successfully</h2>
                <p className="text-xs text-white/30">AI has processed your resume</p>
              </div>
            </div>

            {/* ATS Score */}
            <div className="flex items-center justify-between p-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] mb-8">
              <div>
                <p className="text-xs text-white/30 uppercase tracking-wider font-semibold mb-2">ATS Compatibility Score</p>
                <p className={`text-6xl font-extrabold font-mono ${atsColor}`}>
                  {ats}<span className="text-2xl text-white/20 ml-1">/100</span>
                </p>
                <p className="text-sm text-white/40 mt-2">{atsLabel}</p>
              </div>
              <div className="w-28 h-28 relative score-ring-glow">
                <svg viewBox="0 0 100 100" className="rotate-[-90deg]">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="6" />
                  <circle cx="50" cy="50" r="45" fill="none" stroke={atsStroke}
                    strokeWidth="6" strokeLinecap="round"
                    strokeDasharray="283" strokeDashoffset={283 - (283 * ats) / 100}
                    style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)', animation: 'fill-ring 1.2s ease-out' }} />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-lg font-bold font-mono ${atsColor}`}>{ats}%</span>
                </div>
              </div>
            </div>

            {/* Parsed info */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {[
                { label: 'Name',         val: result.data.parsedData?.name || '—' },
                { label: 'Experience',   val: `${result.data.parsedData?.experience_years || 0} years` },
                { label: 'Email',        val: result.data.parsedData?.email || '—' },
                { label: 'Skills Found', val: `${result.data.skills?.length || 0} detected` },
              ].map(({ label, val }) => (
                <div key={label} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-[10px] text-white/25 uppercase tracking-wider font-semibold mb-1">{label}</p>
                  <p className="text-sm font-medium text-white truncate">{val}</p>
                </div>
              ))}
            </div>

            {/* Skills */}
            {result.data.skills?.length > 0 && (
              <div>
                <p className="text-[10px] text-white/25 mb-3 uppercase tracking-wider font-semibold">Detected Skills</p>
                <div className="flex flex-wrap gap-2">
                  {result.data.skills.slice(0, 24).map(s => (
                    <span key={s} className="skill-tag bg-brand-500/[0.08] text-brand-300 border-brand-500/20">{s}</span>
                  ))}
                  {result.data.skills.length > 24 && (
                    <span className="skill-tag bg-white/[0.03] text-white/30 border-white/[0.06]">+{result.data.skills.length - 24}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: 'View Dashboard', to: '/dashboard', primary: true },
              { label: 'Find Job Matches', to: '/jobs' },
              { label: 'Chat with AI', to: '/chat' },
            ].map(({ label, to, primary }) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                className={`flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold transition-all text-sm ${
                  primary
                    ? 'btn-primary'
                    : 'btn-ghost'
                }`}
              >
                <ArrowRight size={15} /> {label}
              </button>
            ))}
          </div>

          <button onClick={() => { setFile(null); setStatus('idle'); setResult(null) }}
            className="text-sm text-white/25 hover:text-white/50 transition-colors underline underline-offset-4 decoration-white/10">
            Upload a different resume
          </button>
        </div>
      )}
    </div>
  )
}
