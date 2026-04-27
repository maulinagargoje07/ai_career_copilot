const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database/db');

/**
 * Build smart search queries from resume data.
 * Returns 2-3 targeted queries instead of one generic one.
 */
function buildSearchQueries(resume) {
  const parsed = resume.parsedData || {};
  const skills = resume.skills || [];
  const queries = [];

  // Query 1: Latest job title (most relevant)
  const titles = (parsed.experience || []).map(e => e.title).filter(Boolean);
  if (titles.length > 0) {
    queries.push(titles[0]); // e.g. "Software Developer"
  }

  // Query 2: Second job title if different enough
  if (titles.length > 1 && titles[1] !== titles[0]) {
    queries.push(titles[1]); // e.g. "Frontend Web Developer"
  }

  // Query 3: Top 3 skills combined as a role search
  const topSkills = skills.slice(0, 3);
  if (topSkills.length >= 2) {
    queries.push(`${topSkills[0]} ${topSkills[1]} developer`);
  }

  // Fallback if no useful data found
  if (queries.length === 0) {
    queries.push('Software Developer');
    queries.push('Web Developer');
  }

  // Deduplicate & limit to 3
  return [...new Set(queries)].slice(0, 3);
}

/**
 * Scrape LinkedIn public job listings for a given keyword + location.
 */
async function scrapeLinkedIn(page, keywords, location) {
  const jobs = [];
  const query = encodeURIComponent(keywords);
  const loc = encodeURIComponent(location || 'India');
  const url = `https://www.linkedin.com/jobs/search?keywords=${query}&location=${loc}&f_TPR=r604800`;

  console.log(`[Scraper] Searching: "${keywords}" in "${location}"`);

  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 25000 });

    // Scroll to load more
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight));
      await new Promise(r => setTimeout(r, 800));
    }

    const html = await page.content();
    const $ = cheerio.load(html);

    $('.job-search-card').each((i, el) => {
      if (jobs.length >= 10) return;

      const title = $(el).find('h3.base-search-card__title').text().trim();
      const company = $(el).find('h4.base-search-card__subtitle').text().trim();
      const jobLocation = $(el).find('span.job-search-card__location').text().trim();
      const applyUrl = $(el).find('a.base-card__full-link').attr('href');

      // Extract meaningful skill keywords from the title
      const generatedSkills = [...new Set(
        title.split(/[^a-zA-Z0-9.#+]+/)
          .filter(w => w.length > 1)
          .filter(w => !/^(and|or|the|for|with|in|at|of|to|a|an|is|are|was)$/i.test(w))
      )];

      if (title && company && applyUrl) {
        jobs.push({
          id: uuidv4(),
          title,
          company,
          location: jobLocation,
          url: applyUrl,
          source: 'LinkedIn',
          description: `${title} position at ${company} in ${jobLocation}. Searched via: "${keywords}". Apply on LinkedIn for full details.`,
          required_skills: generatedSkills,
          experience_years: 0,
          job_type: 'Full-time',
          salary_range: '',
          searchQuery: keywords
        });
      }
    });
  } catch (err) {
    console.warn(`[Scraper] Failed for "${keywords}":`, err.message);
  }

  return jobs;
}

/**
 * Main entry: runs multiple targeted searches based on resume profile.
 */
async function scrapeJobs(resumeOrKeywords, location = 'India') {
  // Support both old API (string keywords) and new API (resume object)
  let queries;
  if (typeof resumeOrKeywords === 'string') {
    queries = [resumeOrKeywords];
  } else {
    queries = buildSearchQueries(resumeOrKeywords);
  }

  console.log(`[Scraper] Running ${queries.length} targeted searches: ${JSON.stringify(queries)}`);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
  });

  const allJobs = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Run each targeted search
    for (const q of queries) {
      const jobs = await scrapeLinkedIn(page, q, location);
      allJobs.push(...jobs);
      // Small delay between searches to avoid rate limiting
      if (queries.indexOf(q) < queries.length - 1) {
        await new Promise(r => setTimeout(r, 1500));
      }
    }
  } catch (err) {
    console.error('[Scraper] Browser error:', err.message);
  } finally {
    await browser.close();
  }

  // Deduplicate by URL
  const seen = new Set();
  const unique = allJobs.filter(j => {
    const key = j.url.split('?')[0]; // normalize URL
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`[Scraper] ✅ Found ${unique.length} unique jobs across ${queries.length} searches`);

  // Save to DB
  const db = getDB();
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO jobs (id, title, company, description, required_skills, experience_years, location, job_type, salary_range, url, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  unique.forEach(j => {
    insertStmt.run(j.id, j.title, j.company, j.description, JSON.stringify(j.required_skills), j.experience_years, j.location, j.job_type, j.salary_range, j.url, j.source);
  });

  return unique;
}

module.exports = { scrapeJobs };
