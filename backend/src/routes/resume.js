const express = require('express');
const { v4: uuidv4 } = require('uuid');
const upload = require('../middleware/upload');
const { parseResume } = require('../services/resumeParser');
const { getDB } = require('../database/db');

const router = express.Router();

/* POST /api/resume/upload */
router.post('/upload', upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    console.log(`📄  Parsing: ${req.file.originalname}`);
    const { rawText, parsedData, skills, atsScore } = await parseResume(req.file.buffer, req.file.mimetype);

    const id = uuidv4();
    getDB().prepare(`
      INSERT INTO resumes (id, filename, raw_text, parsed_data, skills, ats_score)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, req.file.originalname, rawText.substring(0, 50000), JSON.stringify(parsedData), JSON.stringify(skills), atsScore);

    res.json({ success: true, resumeId: id, data: { filename: req.file.originalname, parsedData, skills, atsScore } });
  } catch (err) { next(err); }
});

/* GET /api/resume/:id */
router.get('/:id', (req, res, next) => {
  try {
    const row = getDB().prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Resume not found.' });
    res.json({ ...row, parsed_data: JSON.parse(row.parsed_data || '{}'), skills: JSON.parse(row.skills || '[]') });
  } catch (err) { next(err); }
});

/* GET /api/resume */
router.get('/', (_req, res, next) => {
  try {
    const rows = getDB().prepare('SELECT id, filename, ats_score, created_at FROM resumes ORDER BY created_at DESC').all();
    res.json(rows);
  } catch (err) { next(err); }
});

/* DELETE /api/resume/:id */
router.delete('/:id', (req, res, next) => {
  try {
    getDB().prepare('DELETE FROM resumes WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
