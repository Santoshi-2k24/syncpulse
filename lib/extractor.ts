import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export interface ExtractedActionItem {
  task: string;
  assignee: string;
  due_date: string | null;
  timestamp_seconds: number;
}

export async function extractActionItemsAndDeadlines(
  segments: { text: string; start: number; end: number }[],
  referenceDateISO: string = new Date().toISOString()
): Promise<ExtractedActionItem[]> {
  const formattedTranscript = segments
    .map((s) => `[${Math.floor(s.start)}s]: ${s.text}`)
    .join("\n");

  const prompt = `
You are a project manager. Extract actionable commitments and sprint deadlines from this timestamped transcript.
Reference date: ${referenceDateISO}

For each action item found:
- "task": Brief description of the task (clean up speech errors, e.g. "auth service", "PostgreSQL").
- "assignee": Name of person responsible.
- "due_date": Target deadline in ISO 8601 string (YYYY-MM-DDTHH:mm:ssZ), or null.
- "timestamp_seconds": The exact integer second start marker where this task was mentioned.

Return strictly JSON:
{
  "action_items": [
    {
      "task": "Migrate auth service to JWT tokens",
      "assignee": "Alex",
      "due_date": "2026-08-28T18:00:00Z",
      "timestamp_seconds": 2
    }
  ]
}

Timestamped Transcript:
${formattedTranscript}
`;

  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    messages: [
      { role: "system", content: "You output valid JSON only." },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.1,
  });

  try {
    const rawContent = completion.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(rawContent);
    return parsed.action_items || [];
  } catch (err) {
    console.error("Failed to parse extracted JSON:", err);
    return [];
  }
}