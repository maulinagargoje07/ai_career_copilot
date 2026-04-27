import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

/* ── Resume ──────────────────────────────────────────────── */
export const uploadResume  = (formData) => api.post('/resume/upload', formData)
export const getResume     = (id)       => api.get(`/resume/${id}`)
export const listResumes   = ()         => api.get('/resume')
export const deleteResume  = (id)       => api.delete(`/resume/${id}`)

/* ── Jobs ────────────────────────────────────────────────── */
export const listJobs      = (params)   => api.get('/jobs', { params })
export const getJob        = (id)       => api.get(`/jobs/${id}`)
export const createJob     = (data)     => api.post('/jobs', data)

/* ── Match ───────────────────────────────────────────────── */
export const runMatch      = (resumeId) => api.post(`/match/${resumeId}`)
export const getMatches    = (resumeId) => api.get(`/match/${resumeId}`)
export const explainMatch  = (resumeId, jobId) => api.post(`/match/explain/${resumeId}/${jobId}`)

/* ── Chat ────────────────────────────────────────────────── */
export const sendMessage   = (data)     => api.post('/chat/message', data)
export const getRoadmap    = (resumeId) => api.get(`/chat/roadmap/${resumeId}`)
export const getInterview  = (jobId)    => api.get(`/chat/interview/${jobId}`)
export const getImprovements = (resumeId) => api.get(`/chat/improve/${resumeId}`)

/* ── Health ──────────────────────────────────────────────── */
export const getHealth     = ()         => api.get('/health')

export default api
