const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database/db');

const router = express.Router();

/* GET /api/jobs */
router.get('/', (req, res, next) => {
  try {
    const { search, location } = req.query;
    let q = 'SELECT * FROM jobs';
    const p = [];

    if (search || location) {
      const clauses = [];
      if (search) {
        clauses.push('(title LIKE ? OR company LIKE ? OR description LIKE ?)');
        p.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      if (location) { clauses.push('location LIKE ?'); p.push(`%${location}%`); }
      q += ' WHERE ' + clauses.join(' AND ');
    }
    q += ' ORDER BY created_at DESC';

    const jobs = getDB().prepare(q).all(...p).map(j => ({
      ...j, required_skills: JSON.parse(j.required_skills || '[]')
    }));
    res.json(jobs);
  } catch (err) { next(err); }
});

/* GET /api/jobs/:id */
router.get('/:id', (req, res, next) => {
  try {
    const j = getDB().prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
    if (!j) return res.status(404).json({ error: 'Job not found.' });
    res.json({ ...j, required_skills: JSON.parse(j.required_skills || '[]') });
  } catch (err) { next(err); }
});

/* POST /api/jobs */
router.post('/', (req, res, next) => {
  try {
    const { title, company, description, required_skills, experience_years, location, job_type, salary_range } = req.body;
    if (!title || !company) return res.status(400).json({ error: 'title and company are required.' });

    const id = uuidv4();
    getDB().prepare(`
      INSERT INTO jobs (id, title, company, description, required_skills, experience_years, location, job_type, salary_range)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, company, description || '',
      JSON.stringify(Array.isArray(required_skills) ? required_skills : []),
      experience_years || 0, location || 'Remote', job_type || 'Full-time', salary_range || '');

    res.json({ success: true, jobId: id });
  } catch (err) { next(err); }
});

/* DELETE /api/jobs/:id */
router.delete('/:id', (req, res, next) => {
  try {
    getDB().prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
