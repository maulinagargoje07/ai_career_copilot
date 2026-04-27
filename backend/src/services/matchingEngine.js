const { getEmbedding, cosineSimilarity } = require('./ollamaService');

/* ── Levenshtein distance for fuzzy skill matching ─────── */
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
  return dp[m][n];
}

function fuzzyMatch(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

/* ── Skill overlap (weighted + fuzzy) ──────────────────── */
function calculateSkillOverlap(resumeSkills, jobSkills) {
  if (!jobSkills?.length) return { score: 100, matched: [], missing: [] };

  const resumeLow = resumeSkills.map(s => s.toLowerCase().trim());
  const matched   = [];
  const missing   = [];

  jobSkills.forEach(jSkill => {
    const jl = jSkill.toLowerCase().trim();
    const hit = resumeLow.some(rs =>
      rs === jl ||
      rs.includes(jl) || jl.includes(rs) ||
      fuzzyMatch(rs, jl) > 0.82
    );
    if (hit) matched.push(jSkill);
    else missing.push(jSkill);
  });

  const score = (matched.length / jobSkills.length) * 100;
  return { score, matched, missing };
}

/* ── Experience score ──────────────────────────────────── */
function calcExperienceScore(resumeYears, required) {
  if (!required) return 100;
  if (resumeYears >= required) {
    const over = resumeYears - required;
    return over <= 2 ? 100 : Math.max(70, 100 - (over - 2) * 4);
  }
  return Math.round((resumeYears / required) * 100);
}

/* ── Single resume ↔ job match ─────────────────────────── */
async function matchResumeToJob(resume, job) {
  const resumeSkills = resume.skills || [];
  const jobSkills    = JSON.parse(job.required_skills || '[]');
  const resumeYears  = resume.parsedData?.experience_years || 0;

  // 1. Skill overlap
  const { score: skillScore, matched, missing } = calculateSkillOverlap(resumeSkills, jobSkills);

  // 2. Experience
  const experienceScore = calcExperienceScore(resumeYears, job.experience_years || 0);

  // 3. Semantic similarity via Ollama embeddings
  let semanticScore = skillScore * 0.85; // fallback if embeddings unavailable
  try {
    const rText = (resume.rawText || '').substring(0, 800);
    const jText = `${job.title} ${job.company} ${(job.description || '').substring(0, 600)}`;
    const [rEmb, jEmb] = await Promise.all([getEmbedding(rText), getEmbedding(jText)]);
    if (rEmb && jEmb) semanticScore = cosineSimilarity(rEmb, jEmb) * 100;
  } catch { /* keep fallback */ }

  // Final formula: Match = 0.50×semantic + 0.30×skill + 0.20×experience
  const matchScore =
    0.50 * semanticScore +
    0.30 * skillScore    +
    0.20 * experienceScore;

  return {
    matchScore:      Math.min(Math.round(matchScore), 100),
    skillScore:      Math.round(skillScore),
    experienceScore: Math.round(experienceScore),
    semanticScore:   Math.round(semanticScore),
    matchedSkills:   matched,
    missingSkills:   missing
  };
}

/* ── Rank all jobs for a resume ────────────────────────── */
async function rankJobsForResume(resume, jobs) {
  const results = await Promise.all(
    jobs.map(async job => ({ job, ...(await matchResumeToJob(resume, job)) }))
  );
  return results.sort((a, b) => b.matchScore - a.matchScore);
}

module.exports = { matchResumeToJob, rankJobsForResume };
