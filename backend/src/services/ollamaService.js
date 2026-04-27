const axios = require('axios');

const OLLAMA_BASE = process.env.OLLAMA_URL   || 'http://localhost:11434';
const CHAT_MODEL  = process.env.OLLAMA_MODEL || 'llama3';
const EMBED_MODEL = process.env.EMBED_MODEL  || 'nomic-embed-text';

/* ── Chat ──────────────────────────────────────────────── */
async function chat(prompt, systemPrompt = '', optionOverrides = {}) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  try {
    const res = await axios.post(`${OLLAMA_BASE}/api/chat`, {
      model: CHAT_MODEL,
      messages,
      stream: false,
      options: { temperature: 0.1, top_p: 0.9, num_predict: 1024, ...optionOverrides }
    }, { timeout: 180_000 });

    return res.data.message?.content?.trim() || '';
  } catch (err) {
    const hint = err.code === 'ECONNREFUSED'
      ? 'Ollama is not running. Start it with: ollama serve'
      : err.message;
    throw new Error(`AI service error: ${hint}`);
  }
}

/* ── Embeddings ────────────────────────────────────────── */
async function getEmbedding(text) {
  try {
    const res = await axios.post(`${OLLAMA_BASE}/api/embeddings`, {
      model: EMBED_MODEL,
      prompt: text.substring(0, 2000)
    }, { timeout: 60_000 });
    return res.data.embedding || null;
  } catch {
    return null; // graceful — embeddings are optional enhancement
  }
}

/* ── Cosine similarity ─────────────────────────────────── */
function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na  += a[i] * a[i];
    nb  += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/* ── Status check ──────────────────────────────────────── */
async function checkOllamaStatus() {
  try {
    const res = await axios.get(`${OLLAMA_BASE}/api/tags`, { timeout: 4000 });
    const models = (res.data.models || []).map(m => m.name);
    return { online: true, models };
  } catch {
    return { online: false, models: [] };
  }
}

module.exports = { chat, getEmbedding, cosineSimilarity, checkOllamaStatus };
