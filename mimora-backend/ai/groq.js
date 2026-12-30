/** One request to Groq that must answer in the given JSON shape. The key stays on this computer. */
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const URL = process.env.GROQ_URL || 'https://api.groq.com/openai/v1/chat/completions';

class AiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const REASONS = {
  401: 'Groq refused the key. Run npm run ai:key again.',
  403: 'Groq refused the request. Check your account at console.groq.com.',
  429: 'The free limit is used up for now. Mimora uses its built-in tips until it resets.',
};

async function ask({ instructions, data, name, schema }) {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: MODEL,
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 1500,
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: JSON.stringify(data) },
      ],
      response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
    }),
  }).catch(() => {
    throw new AiError(502, 'Groq could not be reached. Check the internet connection.');
  });
  if (!res.ok) {
    throw new AiError(res.status === 429 ? 429 : 502, REASONS[res.status] ?? `Groq answered with error ${res.status}.`);
  }
  try {
    return JSON.parse((await res.json()).choices[0].message.content);
  } catch {
    throw new AiError(502, 'Groq sent an answer that could not be read.');
  }
}

module.exports = { ask, AiError, MODEL };
