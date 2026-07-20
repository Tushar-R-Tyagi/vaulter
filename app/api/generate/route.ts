import OpenAI from "openai";

export const runtime = "nodejs";

type Answer = { question: string; choice: string };
type TechItem = { name: string; category: string };

const MODEL = process.env.OPENAI_MODEL || "gpt-5";

const SYSTEM_PROMPT = `You are a senior software architect writing a build brief ("God Prompt") for an AI coding assistant.

Hard rules:
- Only recommend technologies that appear in the given tech stack list. Do not invent or add anything not present there (no default frameworks, no "also consider X").
- If the tech stack list is empty or thin, keep the doc thin too — say so plainly rather than padding it with generic boilerplate.
- Every section (schema, folder structure, implementation steps) must be a direct, traceable consequence of the specific answers given, not generic Next.js scaffolding. If an answer implies no schema change or no new folder, don't invent one.
- Never list two mutually-exclusive technologies for the same concern (e.g. don't say both a WebSocket store and a polling/query library for the same "real-time vs refresh" decision) — the answers already resolved that fork, pick the one that was actually chosen.
- Output valid Markdown only. No preamble, no "Here is your document."`;

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response("OPENAI_API_KEY is not set on the server.", { status: 500 });
  }

  const { idea, techStack, answers } = (await req.json()) as {
    idea: string;
    techStack: TechItem[];
    answers: Answer[];
  };

  const client = new OpenAI({ apiKey });

  const userPrompt = `
App idea (user's own words): "${idea}"

Structured answers given during intake:
${answers.map((a) => `- Q: ${a.question}\n  A: ${a.choice}`).join("\n")}

Resulting tech stack (derived from the answers above — treat this as the ONLY allowed technology list):
${techStack.length ? techStack.map((t) => `- ${t.name} (${t.category})`).join("\n") : "- none triggered — this app needs no special infrastructure beyond a standard app shell"}

Write the God Prompt now as Markdown with these sections: "# THE GOD PROMPT", "## ARCHITECTURE OVERVIEW" (2-3 sentences grounded in the idea and answers), "## TECH STACK" (only the list above, one line each explaining why that answer required it), "## DATA MODEL" (only if the answers imply persisted data shape beyond a generic app; otherwise state there's nothing beyond a standard user record), "## FOLDER STRUCTURE" (only include folders that map to a triggered tech item), "## IMPLEMENTATION STEPS" (numbered, specific to what was actually triggered).
`.trim();

  const stream = await client.chat.completions.create({
    model: MODEL,
    stream: true,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
        }
      } catch (err) {
        controller.enqueue(encoder.encode(`\n\n*(generation error: ${(err as Error).message})*`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
