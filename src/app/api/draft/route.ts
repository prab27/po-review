import { findFixture, QUOTE } from "../../../logic/fixtures";
import { ACTIVE_RULE } from "../../../logic/rules";
import { buildDraftPrompt, DRAFT_SYSTEM_PROMPT } from "../../../server/draft-prompt";
import { generateText } from "../../../server/gemini";

export const maxDuration = 30;

/**
 * Takes a PO number and version, not field values. The fields are looked up
 * here, so this public endpoint cannot be used to send arbitrary text to the LLM.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: unknown; version?: unknown } | null;
  if (typeof body?.id !== "string" || typeof body.version !== "number") {
    return Response.json({ error: "Send a PO id and version." }, { status: 400 });
  }

  const po = findFixture(body.id, body.version);
  if (!po) return Response.json({ error: "PO version not found." }, { status: 404 });

  if (ACTIVE_RULE.assess(po, QUOTE).recommendation !== "Needs review") {
    return Response.json({ error: "This PO does not need review." }, { status: 409 });
  }

  try {
    const note = await generateText(DRAFT_SYSTEM_PROMPT, buildDraftPrompt(po, QUOTE));
    return Response.json({ note });
  } catch (error) {
    console.error(`Draft failed for ${po.id} v${po.version}:`, error);
    return Response.json({ error: "Draft unavailable." }, { status: 503 });
  }
}
