const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { chat } = require('../services/ollamaService');
const { getDB } = require('../database/db');

const router = express.Router();

/* POST /api/chat/message */
router.post('/message', async (req, res, next) => {
  try {
    const { message, resumeId, sessionId } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'message is required.' });

    const db  = getDB();
    const sid = sessionId || uuidv4();

    // Build resume context
    let resumeCtx = '';
    if (resumeId) {
      const row = db.prepare('SELECT parsed_data, skills, ats_score FROM resumes WHERE id = ?').get(resumeId);
      if (row) {
        const p = JSON.parse(row.parsed_data || '{}');
        const s = JSON.parse(row.skills || '[]');
        resumeCtx = `
CANDIDATE PROFILE (use this for personalised advice):
- Name: ${p.name || 'Not provided'}
- Skills: ${s.slice(0, 20).join(', ')}
- Experience: ${p.experience_years || 0} years
- Latest role: ${p.experience?.[0]?.title || 'N/A'} @ ${p.experience?.[0]?.company || 'N/A'}
- Education: ${p.education?.[0]?.degree || 'N/A'} from ${p.education?.[0]?.institution || 'N/A'}
- ATS Score: ${row.ats_score}/100`;
      }
    }

    // Retrieve recent history
    const history = db.prepare(`
      SELECT role, content FROM chat_history
      WHERE session_id = ?
      ORDER BY created_at DESC LIMIT 8
    `).all(sid).reverse();

    const historyCtx = history.map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n');

    const system = `You are an elite AI Career Copilot. Your purpose is to provide highly actionable, accurate, and relevant advice for software engineers.
Guidelines:
1. Provide precise and practical advice. Avoid generic filler.
2. Tailor your advice strictly to the user's query and the provided candidate profile.
3. Be professional, direct, and encouraging.
4. Keep your responses concise (3-4 paragraphs max).
5. FORMATTING: Output plain text with clear line breaks and bullet points (using '-'). DO NOT use Markdown formatting like ** or ##.

${resumeCtx}`;

    const fullPrompt = historyCtx
      ? `Previous conversation:\n${historyCtx}\n\nUser: ${message}`
      : message;

    const response = await chat(fullPrompt, system);

    // Persist
    const ts = Date.now();
    db.prepare('INSERT INTO chat_history (id, session_id, resume_id, role, content) VALUES (?, ?, ?, ?, ?)')
      .run(`${sid}_u_${ts}`, sid, resumeId || null, 'user', message);
    db.prepare('INSERT INTO chat_history (id, session_id, resume_id, role, content) VALUES (?, ?, ?, ?, ?)')
      .run(`${sid}_a_${ts}`, sid, resumeId || null, 'assistant', response);

    res.json({ response, sessionId: sid });
  } catch (err) { next(err); }
});

/* GET /api/chat/roadmap/:resumeId */
router.get('/roadmap/:resumeId', async (req, res, next) => {
  try {
    const row = getDB().prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.resumeId);
    if (!row) return res.status(404).json({ error: 'Resume not found.' });

    const p = JSON.parse(row.parsed_data || '{}');
    const s = JSON.parse(row.skills || '[]');

    const prompt = `Create a realistic, highly actionable 6-month career roadmap for this candidate:

Current Skills: ${s.slice(0, 20).join(', ')}
Experience: ${p.experience_years || 0} years
Latest Role: ${p.experience?.[0]?.title || 'Not specified'}
Education: ${p.education?.[0]?.degree || 'Not specified'}

Guidelines:
- Structure the roadmap month-by-month (Month 1-2, Month 3-4, Month 5-6).
- Provide specific skills to learn, precise project ideas, and actionable application strategies.
- Be highly relevant to the candidate's current skills and experience level.
- FORMATTING: Output plain text with clear line breaks and bullet points (using '-'). DO NOT use Markdown formatting like ** or ##. Use capital letters for headings (e.g., MONTH 1-2: FOUNDATION).`;

    const roadmap = await chat(prompt);
    res.json({ roadmap });
  } catch (err) { next(err); }
});

/* GET /api/chat/interview/:jobId */
router.get('/interview/:jobId', async (req, res, next) => {
  try {
    const job = getDB().prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    const jobSkills = JSON.parse(job.required_skills || '[]');

    const prompt = `Generate 8 highly targeted, realistic interview questions for this role:

Role: ${job.title} at ${job.company}
Required Skills: ${jobSkills.join(', ')}
Experience Needed: ${job.experience_years}+ years

Structure the response into these sections:
TECHNICAL QUESTIONS (3 questions)
BEHAVIORAL QUESTIONS (2 questions)
SYSTEM DESIGN / PROBLEM SOLVING (2 questions)
CULTURE FIT (1 question)

For each question, briefly outline what a strong answer should include.
Make questions specific to the tech stack and seniority level. Ensure they are not generic.

FORMATTING: Output plain text with clear line breaks and bullet points (using '-'). DO NOT use Markdown formatting like ** or ##. Use capital letters for section headings.`;

    const questions = await chat(prompt);
    res.json({ questions, jobTitle: job.title, company: job.company });
  } catch (err) { next(err); }
});

/* GET /api/chat/improve/:resumeId */
router.get('/improve/:resumeId', async (req, res, next) => {
  try {
    const row = getDB().prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.resumeId);
    if (!row) return res.status(404).json({ error: 'Resume not found.' });

    const p = JSON.parse(row.parsed_data || '{}');
    const s = JSON.parse(row.skills || '[]');

    const prompt = `Analyse this resume and provide 5 highly specific, actionable improvement suggestions:

Name: ${p.name || 'Unknown'}
ATS Score: ${row.ats_score}/100
Skills: ${s.slice(0, 20).join(', ')}
Experience: ${p.experience_years || 0} years
Sections detected: ${p.experience?.length ? 'Experience ✓' : 'Experience ✗'} | ${p.education?.length ? 'Education ✓' : 'Education ✗'} | ${p.projects?.length ? 'Projects ✓' : 'Projects ✗'}

Guidelines:
1. Identify actual weaknesses based on the ATS score and provided data.
2. Tell the user exactly how to fix the issue.
3. Provide 2 example bullet points demonstrating the "quantified achievement" format tailored to their background.

FORMATTING: Output plain text with clear line breaks and bullet points (using '-'). DO NOT use Markdown formatting like ** or ##. Use capital letters for headings like "IMPROVEMENT SUGGESTIONS" and "EXAMPLE BULLET POINTS".`;

    const suggestions = await chat(prompt);
    res.json({ suggestions, atsScore: row.ats_score });
  } catch (err) { next(err); }
});

module.exports = router;
