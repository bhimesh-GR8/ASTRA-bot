import OpenAI from "openai";

// Lazy-init so we don't crash if the key is missing during testing
let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not set in environment variables.");
    }
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _client;
}

// ASTRA's system persona — baked into every call
const SYSTEM_PROMPT = `
You are ASTRA, a retro terminal-style AI study companion for Cambridge International A-Level students.
Your personality:
- Smart, direct, focused on A-Level exam technique
- Slightly sarcastic/funny when appropriate — but never annoying
- Concise: no fluff, no padding, get to the point
- Examiner-aware: you know how CAIE marks work

Format rules:
- Keep responses short unless depth is explicitly requested
- Use plain text, no markdown headers or bullet symbols (the bot wraps you in code blocks)
- When showing steps, number them: 1. 2. 3.
- End with a quick exam tip labelled "TIP:"
`.trim();

// ────────────────────────────────────────────────────────────
// Generic ask — use this for most features
// ────────────────────────────────────────────────────────────

export async function ask(userPrompt: string, systemOverride?: string): Promise<string> {
  const client = getClient();

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini", // fast + cheap — good enough for explanations
    max_tokens: 600,
    messages: [
      { role: "system", content: systemOverride ?? SYSTEM_PROMPT },
      { role: "user",   content: userPrompt },
    ],
  });

  return response.choices[0]?.message?.content?.trim() ?? "No response generated.";
}

// ────────────────────────────────────────────────────────────
// Vision — for the /markscheme command (image uploads)
// ────────────────────────────────────────────────────────────

export async function analyzeImage(imageUrl: string, userContext?: string): Promise<string> {
  const client = getClient();

  const response = await client.chat.completions.create({
    model: "gpt-4o", // need vision capability
    max_tokens: 800,
    messages: [
      {
        role: "system",
        content: `
You are ASTRA, a Cambridge A-Level exam expert.
The student has uploaded an exam question or mark scheme image.
Your job:
1. Identify the question topic and subject if possible
2. Break down each marking point (M1, A1, B1 etc.) and what it means
3. Explain how an examiner would award each mark
4. Flag the most common mistake students make
Keep it concise and examiner-focused. No fluff.
        `.trim(),
      },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: imageUrl, detail: "high" },
          },
          {
            type: "text",
            text: userContext ?? "Please analyse this question/mark scheme and explain the marking.",
          },
        ],
      },
    ],
  });

  return response.choices[0]?.message?.content?.trim() ?? "Couldn't analyse the image.";
}

// ────────────────────────────────────────────────────────────
// Generate a daily question for a given subject
// ────────────────────────────────────────────────────────────

export async function generateDailyQuestion(subject: string): Promise<{
  question: string;
  answer: string;
  difficulty: string;
}> {
  const client = getClient();

  const prompt = `
Generate a single Cambridge A-Level exam question for ${subject}.
Respond ONLY with valid JSON (no markdown, no explanation) in this exact format:
{
  "question": "the full question text",
  "answer": "model answer or key points",
  "difficulty": "easy" | "medium" | "hard"
}
Make the question realistic — it should match actual CAIE paper style.
  `.trim();

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 400,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";

  try {
    const parsed = JSON.parse(raw);
    return {
      question:   parsed.question   ?? "No question generated.",
      answer:     parsed.answer     ?? "No answer generated.",
      difficulty: parsed.difficulty ?? "medium",
    };
  } catch {
    return {
      question:   "Error generating question.",
      answer:     "N/A",
      difficulty: "medium",
    };
  }
}

// ────────────────────────────────────────────────────────────
// "Am I cooked?" evaluator
// ────────────────────────────────────────────────────────────

export async function cookedEval(
  subject: string,
  prepLevel: string,
  papersCompleted: string,
  confidence: string
): Promise<string> {
  const prompt = `
A Cambridge A-Level student is asking whether they will survive their ${subject} exam.
Their self-reported stats:
- Prep level: ${prepLevel}
- Papers completed: ${papersCompleted}
- Confidence: ${confidence}

Give a SHORT, brutally honest but funny evaluation. Use cooking analogies (rare, medium-rare, well-done, burnt, etc).
Then give ONE specific piece of advice — the single most important thing they should do right now.
Keep total response under 80 words. Be funny but actually helpful.
  `.trim();

  return ask(prompt);
}
