/** The second model is tried when the first is busy, over quota or retired. */
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const TIMEOUT_MS = 12_000;

interface GeminiResponse {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
}

async function callModel(model: string, apiKey: string, system: string, prompt: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 2048 },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`${model} returned HTTP ${response.status}`);

  const candidate = ((await response.json()) as GeminiResponse).candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!text || candidate?.finishReason !== "STOP") {
    throw new Error(`${model} gave no complete answer (${candidate?.finishReason ?? "empty"})`);
  }
  return text;
}

export async function generateText(system: string, prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const failures: string[] = [];
  for (const model of MODELS) {
    try {
      return await callModel(model, apiKey, system, prompt);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    }
  }
  throw new Error(failures.join("; "));
}
