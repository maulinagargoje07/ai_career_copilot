const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database/db');
const { rankJobsForResume } = require('../services/matchingEngine');
const { chat } = require('../services/ollamaService');

const router = express.Router();

/* POST /api/match/:resumeId  — run matching */
router.post('/:resumeId', async (req, res, next) => {
  try {
    const { resumeId } = req.params;
    const db = getDB();

    const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(resumeId);
    if (!row) return res.status(404).json({ error: 'Resume not found.' });

    const resume = {
      ...row,
      parsedData: JSON.parse(row.parsed_data || '{}'),
      skills:     JSON.parse(row.skills || '[]'),
      rawText:    row.raw_text
    };

    // Trigger real-time job scraper based on resume profile
    const { scrapeJobs } = require('../services/jobScraperService');
    // Pass full resume object so scraper can build multiple targeted search queries
    await scrapeJobs(resume, 'India');

    const jobs = db.prepare('SELECT * FROM jobs').all();
    if (jobs.length === 0) {
      return res.status(404).json({ error: 'No jobs found after scraping. Please try again later.' });
    }

    console.log(`🔍  Matching resume ${resumeId} against ${jobs.length} jobs…`);
    const ranked = await rankJobsForResume(resume, jobs);

    // Persist top 10
    const save = db.prepare(`
      INSERT OR REPLACE INTO matches
        (id, resume_id, job_id, match_score, skill_overlap, experience_score, semantic_score, missing_skills, matched_skills)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    ranked.slice(0, 10).forEach(m =>
      save.run(uuidv4(), resumeId, m.job.id,
        m.matchScore, m.skillScore, m.experienceScore, m.semanticScore,
        JSON.stringify(m.missingSkills), JSON.stringify(m.matchedSkills))
    );

    res.json({
      success: true,
      totalJobs: jobs.length,
      matches: ranked.map(m => ({
        job: { ...m.job, required_skills: JSON.parse(m.job.required_skills || '[]') },
        scores: { overall: m.matchScore, skills: m.skillScore, experience: m.experienceScore, semantic: m.semanticScore },
        matchedSkills: m.matchedSkills,
        missingSkills: m.missingSkills
      }))
    });
  } catch (err) { next(err); }
});

/* GET /api/match/:resumeId  — fetch saved matches */
router.get('/:resumeId', (req, res, next) => {
  try {
    const rows = getDB().prepare(`
      SELECT m.*, j.title, j.company, j.location, j.salary_range, j.job_type, j.required_skills, j.url, j.source
      FROM matches m
      JOIN jobs j ON m.job_id = j.id
      WHERE m.resume_id = ?
      ORDER BY m.match_score DESC LIMIT 10
    `).all(req.params.resumeId);

    res.json(rows.map(r => ({
      ...r,
      required_skills: JSON.parse(r.required_skills || '[]'),
      missing_skills:  JSON.parse(r.missing_skills  || '[]'),
      matched_skills:  JSON.parse(r.matched_skills  || '[]')
    })));
  } catch (err) { next(err); }
});

/* POST /api/match/explain/:resumeId/:jobId */
router.post('/explain/:resumeId/:jobId', async (req, res, next) => {
  try {
    const { resumeId, jobId } = req.params;
    const db = getDB();

    const row = db.prepare('SELECT parsed_data, skills, ats_score FROM resumes WHERE id = ?').get(resumeId);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
    if (!row || !job) return res.status(404).json({ error: 'Not found.' });

    const parsed    = JSON.parse(row.parsed_data || '{}');
    const skills    = JSON.parse(row.skills || '[]');
    const jobSkills = JSON.parse(job.required_skills || '[]');

    const prompt = `You are a senior career advisor. Analyse this resume-to-job fit and give clear, actionable advice.

CANDIDATE:
- Skills: ${skills.slice(0, 20).join(', ')}
- Total experience: ${parsed.experience_years || 0} years
- Latest role: ${parsed.experience?.[0]?.title || 'N/A'}
- ATS Score: ${row.ats_score}/100

JOB: ${job.title} @ ${job.company}
Required skills: ${jobSkills.join(', ')}
Experience needed: ${job.experience_years}+ years
Location: ${job.location}

Write:
1. **Fit Assessment** – Is this a good match and why? (2 sentences)
2. **Top 3 Strengths** – What makes the candidate competitive
3. **Top 3 Gaps** – What's missing and its impact
4. **One Action Tip** – The single most impactful thing to do before applying

Be direct and specific. No fluff.`;

    const explanation = await chat(prompt);
    res.json({ explanation });
  } catch (err) { next(err); }
});

module.exports = router;
