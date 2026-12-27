import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://test/api/draft", { method: "POST", body: JSON.stringify(body) }));
const answer = (text: string, finishReason = "STOP") =>
  Response.json({ candidates: [{ finishReason, content: { parts: [{ text }] } }] });

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("sends the PO and quote, and asks for the original first on a low-confidence scan", async () => {
  fetchMock.mockResolvedValueOnce(answer("Check: the scan."));
  const response = await post({ id: "PO-008", version: 1 });
  expect(await response.json()).toEqual({ note: "Check: the scan." });

  const [url, init] = fetchMock.mock.calls[0];
  expect(String(url)).not.toContain("test-key");
  const prompt = JSON.parse(init!.body as string).contents[0].parts[0].text;
  expect(prompt).toContain("unit price ₹1,800");
  expect(prompt).toContain("unit price ₹1,300");
  expect(prompt).toContain("Check the original document before contacting the buyer");
});

it("never tells the model a verified outcome", async () => {
  fetchMock.mockResolvedValueOnce(answer("ok"));
  await post({ id: "PO-006", version: 1 });
  expect(fetchMock.mock.calls[0][1]!.body).not.toContain("1,800");
});

it("tries the second model when the first is busy", async () => {
  fetchMock.mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(answer("ok"));
  expect((await post({ id: "PO-002", version: 1 })).status).toBe(200);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("reports the draft as unavailable when the provider fails", async () => {
  fetchMock.mockImplementation(async () => answer("cut o", "MAX_TOKENS"));
  const response = await post({ id: "PO-002", version: 1 });
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "Draft unavailable." });
});

it("reports the draft as unavailable when no key is set", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  expect((await post({ id: "PO-002", version: 1 })).status).toBe(503);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("rejects bad requests without calling the model", async () => {
  expect((await post({ id: "PO-002" })).status).toBe(400);
  expect((await post({ id: "PO-999", version: 1 })).status).toBe(404);
  expect((await post({ id: "PO-001", version: 1 })).status).toBe(409);
  expect(fetchMock).not.toHaveBeenCalled();
});
