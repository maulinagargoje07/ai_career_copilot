const pdfParse = require('pdf-parse');
const mammoth  = require('mammoth');

/* ── Tech skill dictionary ─────────────────────────────── */
const TECH_SKILLS = [
  // Languages
  'JavaScript','TypeScript','Python','Java','C++','C#','Go','Rust','Ruby','PHP','Swift','Kotlin','Scala','R','C',
  // Frontend
  'React','React.js','Vue','Angular','Next.js','Nuxt.js','Svelte','HTML','HTML5','CSS','CSS3','Sass','Tailwind CSS','Bootstrap','Redux','Zustand','ThreeJS','Three.js',
  // Backend
  'Node.js','Express','Express.js','FastAPI','Django','Flask','Spring Boot','Laravel','Rails','NestJS','Hapi',
  // Databases
  'PostgreSQL','MySQL','MongoDB','Redis','SQLite','Elasticsearch','Cassandra','DynamoDB','Firestore','Oracle',
  // Cloud & DevOps
  'AWS','GCP','Azure','Docker','Kubernetes','Terraform','Jenkins','GitHub Actions','CI/CD','Nginx','Linux','Bash',
  // ML / Data
  'Machine Learning','Deep Learning','TensorFlow','PyTorch','Scikit-learn','NLP','Computer Vision',
  'Pandas','NumPy','Matplotlib','Tableau','Power BI','Spark','Hadoop','MLflow','LangChain',
  // APIs & Architecture
  'REST API','GraphQL','gRPC','Microservices','WebSockets','Kafka','RabbitMQ','Redis Pub/Sub',
  // Mobile
  'React Native','Flutter','iOS','Android','SwiftUI','Expo',
  // Tools
  'Git','GitHub','GitLab','Jira','Confluence','Figma','Postman','Swagger','VS Code',
  // Practices
  'Agile','Scrum','TDD','BDD','CI/CD','DevOps','Monitoring','Prometheus','Grafana','Data Structures'
];

// Pre-compile all skill regex patterns once at module load (major perf win)
const SKILL_PATTERNS = TECH_SKILLS.map(skill => ({
  skill,
  regex: new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
}));

/* ── Raw text extraction ───────────────────────────────── */
async function extractRawText(buffer, mimetype) {
  if (mimetype === 'application/pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  }
  if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimetype === 'application/msword'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error('Unsupported file type. Only PDF and DOCX are allowed.');
}

/* ── Fast regex skill extraction (pre-compiled) ────────── */
function extractSkillsWithRegex(text) {
  const found = [];
  for (const { skill, regex } of SKILL_PATTERNS) {
    if (regex.test(text)) found.push(skill);
  }
  return found;
}

/* ── Experience years heuristic ────────────────────────── */
function extractExperienceYears(text) {
  const explicitPatterns = [
    /(\d+)\+?\s*years?\s+of\s+(?:experience|exp)/gi,
    /(\d+)\+?\s*yrs?\s+of\s+(?:experience|exp)/gi,
    /experience[:\s]+(\d+)\+?\s*years?/gi,
    /(\d+)\s*years?\s+(?:of\s+)?experience/gi
  ];

  let max = 0;
  explicitPatterns.forEach(re => {
    let m;
    while ((m = re.exec(text)) !== null) {
      const y = parseInt(m[1]);
      if (y < 40) max = Math.max(max, y);
    }
  });

  // Fallback: sum date ranges
  const rangeRe = /20(\d{2})\s*[-–]\s*(20(\d{2})|present|current)/gi;
  let total = 0, m2;
  while ((m2 = rangeRe.exec(text)) !== null) {
    const start = 2000 + parseInt(m2[1]);
    const end   = /present|current/i.test(m2[2])
      ? new Date().getFullYear()
      : 2000 + parseInt(m2[3]);
    const diff = end - start;
    if (diff > 0 && diff < 30) total += diff;
  }

  return Math.min(Math.max(max, Math.min(total, 25)), 35);
}

/* ── Fast regex-based contact extraction ───────────────── */
function extractContact(text) {
  const emailMatch    = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  const phoneMatch    = text.match(/[\+\d][\d\s\-().]{7,15}\d/);
  const linkedinMatch = text.match(/linkedin\.com\/in\/[\w-]+/i);
  const githubMatch   = text.match(/github\.com\/[\w-]+/i);
  return {
    email:    emailMatch?.[0] || null,
    phone:    phoneMatch?.[0]?.trim() || null,
    linkedin: linkedinMatch ? `https://${linkedinMatch[0]}` : null,
    github:   githubMatch   ? `https://${githubMatch[0]}`   : null,
  };
}

/* ── Fast regex-based name extraction ──────────────────── */
function extractName(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (const line of lines.slice(0, 5)) {
    // Name is usually 2-4 words, no special chars, no @, not too long
    if (line.length < 50 && !line.includes('@') && !line.includes('http') &&
        /^[A-Z][a-zA-Z'.]+(\s+[A-Z][a-zA-Z'.]+){0,3}$/.test(line)) {
      return line;
    }
  }
  // Fallback: first short line
  const first = lines[0];
  return (first && first.length < 50 && !first.includes('@')) ? first : null;
}

/* ── Robust experience extraction ──────────────────────── */
function extractExperience(text) {
  const experiences = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // Normalize spaced-out text: "P R O F E S S I O N A L" → "PROFESSIONAL"
  function normalizeSpaced(str) {
    // Detect if most chars are separated by spaces (e.g. "A I / B I   A n a l y s t")
    if (/^[A-Z]\s[A-Z]\s/i.test(str) || /[A-Z]\s{2,}[A-Z]/i.test(str)) {
      return str.replace(/\s+/g, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    }
    return str;
  }

  const MONTHS = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const DATE_RE = new RegExp(
    `(${MONTHS}\\s*\\d{4}|\\d{4})\\s*[-–]\\s*(${MONTHS}\\s*\\d{4}|\\d{4}|[Pp]resent|[Cc]urrent|[Nn]ow)`
  );

  const sectionHeaders = /^(Education|Technical\s+Skills|Skills|Projects|Certifications|Achievements|Awards|Languages|Interests|Hobbies|Publications|References|CO\/EXTRA|EXTRACURRICULAR|ACTIVITIES)/i;

  // Find the "Experience" section boundaries (handles spaced-out headers)
  let expStart = -1, expEnd = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const normalized = normalizeSpaced(lines[i]);
    if (/experience|PROFESSIONALEXPERIENCE/i.test(normalized) && !/years?\s+of\s+experience/i.test(normalized)) {
      expStart = i + 1;
    } else if (expStart >= 0 && (sectionHeaders.test(normalized) || sectionHeaders.test(lines[i]))) {
      expEnd = i;
      break;
    }
  }

  // --- Strategy 1: Date-based parsing within experience section ---
  if (expStart >= 0) {
    for (let i = expStart; i < expEnd; i++) {
      const line = lines[i];

      // Title + date concatenated: "Software DeveloperMay 2024 – Nov 2024"
      const embedded = line.match(new RegExp(
        `^(.+?)(${MONTHS}\\s*\\d{4}|\\d{4})\\s*[-–]\\s*(${MONTHS}\\s*\\d{4}|\\d{4}|[Pp]resent|[Cc]urrent|[Nn]ow)$`
      ));
      if (embedded && embedded[1].trim().length > 2) {
        const entry = parseExperienceBlock(lines, i, expEnd, embedded[1].trim(), `${embedded[2]} – ${embedded[3]}`);
        experiences.push(entry);
        continue;
      }

      // Line IS a date range (title on previous line)
      const dateOnly = line.match(DATE_RE);
      if (dateOnly && line.replace(DATE_RE, '').trim().length < 15) {
        let title = '';
        for (let j = i - 1; j >= expStart; j--) {
          if (!lines[j].startsWith('–') && !lines[j].startsWith('•') && lines[j].length > 2) {
            title = lines[j]; break;
          }
        }
        if (title && !DATE_RE.test(title) && !sectionHeaders.test(title)) {
          const entry = parseExperienceBlock(lines, i, expEnd, title, dateOnly[0]);
          experiences.push(entry);
        }
        continue;
      }
    }
  }

  // --- Strategy 2: Freeform paragraph parsing (no dates, role-based detection) ---
  if (experiences.length === 0 && expStart >= 0) {
    const roleRe = /^(Technical Intern|Intern|Developer|Engineer|Lead|Manager|Analyst|Consultant|Designer|Architect|Coordinator|Head|Director|Founder|Co-Founder)\b/i;
    const atCompanyRe = /\bat\s+([A-Z][\w\s.&-]{2,40}?)(?:\s*[.,]|\s*$)/;

    for (let i = expStart; i < expEnd; i++) {
      const line = lines[i];

      // Look for lines starting with a role keyword or containing "role - description at Company"
      const roleMatch = line.match(roleRe);
      const dashRole = line.match(/^(.+?)\s*[-–]\s+(.{15,})/);

      if (roleMatch || (dashRole && dashRole[1].length < 40)) {
        let title = roleMatch ? roleMatch[0] : dashRole[1].trim();
        let description = roleMatch ? line.substring(roleMatch[0].length).replace(/^\s*[-–]\s*/, '').trim() : dashRole[2].trim();

        // Try to extract company from "at CompanyName" in the description
        let company = '';
        const companyMatch = description.match(atCompanyRe);
        if (companyMatch) company = companyMatch[1].trim().replace(/[.,]+$/, '');

        // Gather continuation lines
        for (let j = i + 1; j < expEnd && j < i + 5; j++) {
          const next = lines[j];
          if (next.length > 10 && !roleRe.test(next) && !next.match(/^[A-Z].*[-–]\s/) && !sectionHeaders.test(normalizeSpaced(next))) {
            description += ' ' + next;
            if (!company) {
              const cm = next.match(atCompanyRe);
              if (cm) company = cm[1].trim().replace(/[.,]+$/, '');
            }
          } else break;
        }

        if (title.length > 2 && description.length > 10) {
          experiences.push({ title, company, duration: '', description: description.substring(0, 300) });
        }
      }
    }
  }

  // --- Strategy 3: Global fallback with embedded dates ---
  if (experiences.length === 0) {
    for (let i = 0; i < lines.length; i++) {
      const embedded = lines[i].match(new RegExp(
        `^(.+?)(${MONTHS}\\s*\\d{4}|\\d{4})\\s*[-–]\\s*(${MONTHS}\\s*\\d{4}|\\d{4}|[Pp]resent|[Cc]urrent|[Nn]ow)$`
      ));
      if (embedded && embedded[1].trim().length > 3 && embedded[1].trim().length < 60) {
        const title = embedded[1].trim();
        if (/education|university|college|b\.?tech|school|degree/i.test(title)) continue;
        const entry = parseExperienceBlock(lines, i, lines.length, title, `${embedded[2]} – ${embedded[3]}`);
        experiences.push(entry);
      }
    }
  }

  return experiences;
}

/**
 * Given a title line index, extract company from the next line and bullet descriptions.
 */
function parseExperienceBlock(lines, dateLineIdx, endIdx, title, duration) {
  let company = '';
  let startDesc = dateLineIdx + 1;

  // Next non-bullet line after the date line is the company
  if (dateLineIdx + 1 < endIdx) {
    const nextLine = lines[dateLineIdx + 1];
    if (!nextLine.startsWith('–') && !nextLine.startsWith('•') && !nextLine.startsWith('*') && nextLine.length > 1) {
      // Split company from location: "VidyarthiMitraPune, India" or "Google, Mountain View"
      const locSplit = nextLine.match(/^(.+?)\s*([A-Z][a-z]+(?:,\s*[A-Z][a-z]+)+)$/);
      company = locSplit ? locSplit[1].trim() : nextLine;
      startDesc = dateLineIdx + 2;
    }
  }

  // Collect bullet descriptions
  const descLines = [];
  for (let j = startDesc; j < endIdx && j < startDesc + 8; j++) {
    const l = lines[j];
    if (l.startsWith('–') || l.startsWith('•') || l.startsWith('*') || l.startsWith('-')) {
      descLines.push(l.replace(/^[–•*-]\s*/, '').trim());
    } else if (descLines.length > 0) {
      // Continuation of previous bullet (doesn't start with bullet marker but no new entry)
      if (l.length > 10 && !l.match(/^[A-Z].*\d{4}/)) {
        descLines[descLines.length - 1] += ' ' + l;
      } else break;
    } else break;
  }

  return { title, company, duration, description: descLines.join(' | ') };
}

/* ── Robust education extraction ───────────────────────── */
function extractEducation(text) {
  const education = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // Look for degree lines
  const degreeRe = /(?:Bachelor|B\.?S\.?|B\.?A\.?|B\.?Tech|B\.?E\.?|Master|M\.?S\.?|M\.?A\.?|M\.?Tech|M\.?E\.?|MBA|Ph\.?D\.?|Doctor)(?:\s*(?:of|in|\.))\s*([^,\n]{3,80})/i;

  for (let i = 0; i < lines.length; i++) {
    const dm = lines[i].match(degreeRe);
    if (dm) {
      let degree = dm[0].trim();
      // Clean up concatenated text like "B.Tech in Computer Science and EngineeringGraduation: 2027"
      const gradMatch = degree.match(/^(.+?)(Graduation|Expected|Graduating|Class of)/i);
      if (gradMatch) degree = gradMatch[1].trim();

      let year = '';
      const yearMatch = lines[i].match(/(20\d{2})/g);
      if (yearMatch) year = yearMatch[yearMatch.length - 1];

      // Look for institution in surrounding lines
      let institution = '';
      for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 2); j++) {
        const instMatch = lines[j].match(/(?:University|Institute|College|School)[\w\s,]*|(?:IIT|NIT|BITS|MIT)\s*[\w\s]*/i);
        if (instMatch) { institution = instMatch[0].trim(); break; }
      }

      education.push({ degree, institution, year });
    }
  }

  // Fallback: look for institution names even without degree keyword
  if (education.length === 0) {
    const instRe = /(?:University|Institute|College|School)\s+(?:of\s+)?[\w\s]{3,50}/gi;
    let m;
    while ((m = instRe.exec(text)) !== null) {
      const yearMatch = text.substring(m.index, m.index + 100).match(/(20\d{2})/g);
      education.push({ degree: '', institution: m[0].trim(), year: yearMatch ? yearMatch[yearMatch.length - 1] : '' });
    }
  }

  return education;
}

/* ── Robust summary extraction ─────────────────────────── */
function extractSummary(text) {
  // Match section header then grab everything until the next section header
  const summaryRe = /(?:Professional\s+)?(?:Summary|Objective|About\s+Me|Profile|Overview)[:\s]*\n([\s\S]*?)(?:\n(?:Experience|Education|Skills|Technical|Projects|Certifications|Work|Employment))/i;
  const m = text.match(summaryRe);
  if (m) {
    return m[1].trim().replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').substring(0, 500);
  }
  // Fallback: grab paragraph after any summary-like heading
  const fallbackRe = /(?:Summary|Objective|Profile|Overview)[:\s]*\n?(.{30,500})/i;
  const fb = text.match(fallbackRe);
  return fb ? fb[1].trim().replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').substring(0, 500) : null;
}

/* ── ATS score ─────────────────────────────────────────── */
function calculateATSScore(text, parsedData) {
  let score = 0;

  // Section presence (40 pts)
  const sections = {
    education:  /education|degree|university|college|bachelor|master|b\.?tech|m\.?tech|phd/i,
    experience: /experience|work history|employment|worked at|professional/i,
    skills:     /skills|technologies|technical|proficienc/i,
    contact:    /email|phone|mobile|linkedin|github/i,
    summary:    /summary|objective|about|profile|overview/i
  };
  Object.values(sections).forEach(re => { if (re.test(text)) score += 8; });

  // Skill density (30 pts)
  const skillCount = extractSkillsWithRegex(text).length;
  score += Math.min(skillCount * 2.5, 30);

  // Word count sweet-spot (15 pts)
  const wc = text.split(/\s+/).filter(Boolean).length;
  if (wc >= 300 && wc <= 1500) score += 15;
  else if (wc >= 200) score += 10;
  else score += 4;

  // Contact completeness (15 pts)
  if (/[\w.-]+@[\w.-]+\.\w+/.test(text))       score += 7;
  if (/[\+\d][\d\s\-().]{8,}/.test(text))       score += 4;
  if (/linkedin\.com/i.test(text))               score += 2;
  if (/github\.com/i.test(text))                 score += 2;

  return Math.min(Math.round(score), 100);
}

/* ── AI-powered structured parsing (optimized) ─────────── */
async function parseWithAI(rawText) {
  const { chat } = require('./ollamaService');

  // Trimmed prompt for much faster inference
  const prompt = `Parse this resume into JSON. Return ONLY JSON, no markdown.
{
  "name":"", "email":"", "phone":"", "linkedin":"", "github":"", "summary":"",
  "experience_years":0,
  "experience":[{"title":"","company":"","duration":"","description":""}],
  "education":[{"degree":"","institution":"","year":""}],
  "skills":{"technical":[],"soft":[],"tools":[]},
  "certifications":[], "projects":[{"name":"","description":"","technologies":[]}]
}

Resume:
${rawText.substring(0, 2500)}

JSON:`;

  try {
    const raw = await chat(prompt, 'You are a resume parser. Output only valid JSON.', { num_predict: 800 });
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[Parser] AI parse failed, using regex fallback:', err.message);
    return null;
  }
}

/* ── Pure regex-based fallback parser ──────────────────── */
function buildFallback(text) {
  const contact = extractContact(text);
  return {
    name:             extractName(text),
    email:            contact.email,
    phone:            contact.phone,
    linkedin:         contact.linkedin,
    github:           contact.github,
    summary:          extractSummary(text),
    experience_years: extractExperienceYears(text),
    experience:       extractExperience(text),
    education:        extractEducation(text),
    certifications:   [],
    projects:         [],
    skills: {
      technical: extractSkillsWithRegex(text),
      soft:      [],
      tools:     []
    }
  };
}

/* ── Main export (hybrid: fast regex + optional AI enrichment) ── */
async function parseResume(buffer, mimetype) {
  const startTime = Date.now();
  console.log('[Parser] Starting resume parse...');

  // Step 1: Extract text (instant: ~100ms)
  const rawText = await extractRawText(buffer, mimetype);
  console.log(`[Parser] Text extracted: ${rawText.length} chars (${Date.now() - startTime}ms)`);

  // Step 2: Fast regex extraction (instant: ~5ms)
  const regexSkills   = extractSkillsWithRegex(rawText);
  const experienceYrs = extractExperienceYears(rawText);
  const regexParsed   = buildFallback(rawText);
  const atsScore      = calculateATSScore(rawText, regexParsed);
  console.log(`[Parser] Regex parsing done: ${regexSkills.length} skills, ${experienceYrs} yrs exp (${Date.now() - startTime}ms)`);

  // Step 3: AI enrichment (runs in parallel, non-blocking for initial response)
  // We try AI but don't block on it — if it's fast, great; if not, regex data is already solid
  let parsedData = regexParsed;

  try {
    // Race AI parsing against a 15-second timeout
    const aiResult = await Promise.race([
      parseWithAI(rawText),
      new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 15000))
    ]);

    if (aiResult) {
      // Merge AI result with regex data (AI gets priority for structured fields, regex for skills)
      parsedData = {
        ...regexParsed,
        ...aiResult,
        // Keep the best data from both sources
        name:             aiResult.name || regexParsed.name,
        email:            aiResult.email || regexParsed.email,
        phone:            aiResult.phone || regexParsed.phone,
        linkedin:         aiResult.linkedin || regexParsed.linkedin,
        github:           aiResult.github || regexParsed.github,
        summary:          aiResult.summary || regexParsed.summary,
        experience_years: aiResult.experience_years || experienceYrs,
        experience:       (aiResult.experience?.length > 0) ? aiResult.experience : regexParsed.experience,
        education:        (aiResult.education?.length > 0) ? aiResult.education : regexParsed.education,
        certifications:   aiResult.certifications || [],
        projects:         aiResult.projects || [],
      };
      console.log(`[Parser] AI enrichment merged (${Date.now() - startTime}ms)`);
    }
  } catch (err) {
    console.warn(`[Parser] AI skipped (${err.message}), using regex-only results (${Date.now() - startTime}ms)`);
  }

  // Step 4: Merge skills (deduplicated)
  const aiTech    = (parsedData.skills?.technical || []).map(s => s.trim()).filter(Boolean);
  const allSkills = [...new Set([...aiTech, ...regexSkills])];

  parsedData.skills            = parsedData.skills || {};
  parsedData.skills.technical  = allSkills;
  parsedData.experience_years  = parsedData.experience_years || experienceYrs;

  console.log(`[Parser] ✅ Done: ${allSkills.length} skills, ATS=${atsScore}, exp=${parsedData.experience_years}yrs (${Date.now() - startTime}ms total)`);

  return { rawText, parsedData, skills: allSkills, atsScore };
}

module.exports = { parseResume, extractSkillsWithRegex };
