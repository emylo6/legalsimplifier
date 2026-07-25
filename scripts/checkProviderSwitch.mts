// ponytail: smallest runnable check for the Task 4.2/4.4 provider-switch logic
// (lib/llm/provider.ts, lib/llm/anthropicClient.ts) — not a full test suite. Mocks
// global.fetch; no real API keys or network calls.
import assert from "node:assert/strict";
import { z } from "zod";
import { resolveProvider, callLlmJson } from "../lib/llm/provider.ts";
import { callClaudeJson } from "../lib/llm/anthropicClient.ts";

const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
}

const TestSchema = z.object({ foo: z.string() });

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

// 1. resolveProvider: only the literal "claude" selects Claude; unset/typo/"deepseek" all
// fall back to the deepseek default (Phase 0-3 baseline).
assert.equal(resolveProvider("claude"), "claude", 'explicit "claude" selects claude');
assert.equal(resolveProvider("deepseek"), "deepseek", 'explicit "deepseek" selects deepseek');
assert.equal(resolveProvider(undefined), "deepseek", "unset env value defaults to deepseek");
assert.equal(resolveProvider("Claude"), "deepseek", 'only an exact "claude" match selects claude');

process.env.ANTHROPIC_API_KEY = "test-key";
process.env.ANTHROPIC_MODEL = "claude-test-model";

// 2. callClaudeJson: happy path parses a text content block as JSON and validates it.
globalThis.fetch = (async (url: string | URL) => {
  assert.ok(String(url).includes("/v1/messages"), "calls the Claude Messages endpoint");
  return jsonResponse({ content: [{ type: "text", text: JSON.stringify({ foo: "bar" }) }], stop_reason: "end_turn" });
}) as typeof fetch;

const happyResult = await callClaudeJson("system", "user", TestSchema);
assert.deepEqual(happyResult, { foo: "bar" }, "parses a well-formed Claude JSON response");

// 3. callClaudeJson: strips a ```json fence around otherwise-valid JSON (Claude has no
// response_format: json_object equivalent, unlike DeepSeek).
globalThis.fetch = (async () =>
  jsonResponse({
    content: [{ type: "text", text: '```json\n{"foo": "fenced"}\n```' }],
    stop_reason: "end_turn",
  })) as typeof fetch;
const fencedResult = await callClaudeJson("system", "user", TestSchema);
assert.deepEqual(fencedResult, { foo: "fenced" }, "strips a ```json code fence before parsing");

// 4. callClaudeJson: a safety refusal throws instead of returning an empty/silent result.
globalThis.fetch = (async () => jsonResponse({ content: [], stop_reason: "refusal" })) as typeof fetch;
await assert.rejects(
  () => callClaudeJson("system", "user", TestSchema),
  /refusal/i,
  "throws on stop_reason: refusal"
);

// 5. callClaudeJson: JSON that doesn't match the provided schema is rejected, not coerced.
globalThis.fetch = (async () =>
  jsonResponse({
    content: [{ type: "text", text: JSON.stringify({ foo: 123 }) }],
    stop_reason: "end_turn",
  })) as typeof fetch;
await assert.rejects(
  () => callClaudeJson("system", "user", TestSchema),
  /did not match the expected schema/,
  "rejects a response whose JSON doesn't match the provided schema"
);

// 6. callClaudeJson: missing ANTHROPIC_API_KEY / ANTHROPIC_MODEL fails fast, mirroring
// callDeepSeekJson's fail-fast on missing DEEPSEEK_API_KEY / DEEPSEEK_MODEL.
delete process.env.ANTHROPIC_API_KEY;
await assert.rejects(
  () => callClaudeJson("system", "user", TestSchema),
  /ANTHROPIC_API_KEY is not set/,
  "fails fast without ANTHROPIC_API_KEY"
);
process.env.ANTHROPIC_API_KEY = "test-key";
delete process.env.ANTHROPIC_MODEL;
await assert.rejects(
  () => callClaudeJson("system", "user", TestSchema),
  /ANTHROPIC_MODEL is not set/,
  "fails fast without ANTHROPIC_MODEL"
);
process.env.ANTHROPIC_MODEL = "claude-test-model";

// 7. callLlmJson dispatches to the right client based on the resolved provider - the
// externally observable difference is which endpoint gets called.
process.env.DEEPSEEK_API_KEY = "test-key";
process.env.DEEPSEEK_MODEL = "deepseek-test-model";

let calledUrl = "";
globalThis.fetch = (async (url: string | URL) => {
  calledUrl = String(url);
  if (calledUrl.includes("api.anthropic.com")) {
    return jsonResponse({
      content: [{ type: "text", text: JSON.stringify({ foo: "claude" }) }],
      stop_reason: "end_turn",
    });
  }
  return jsonResponse({ choices: [{ message: { content: JSON.stringify({ foo: "deepseek" }) } }] });
}) as typeof fetch;

const claudeDispatch = await callLlmJson("claude", "system", "user", TestSchema);
assert.ok(calledUrl.includes("api.anthropic.com"), 'provider "claude" hits the Claude endpoint');
assert.deepEqual(claudeDispatch, { foo: "claude" }, 'provider "claude" returns the Claude response');

const deepseekDispatch = await callLlmJson("deepseek", "system", "user", TestSchema);
assert.ok(calledUrl.includes("api.deepseek.com"), 'provider "deepseek" hits the DeepSeek endpoint');
assert.deepEqual(deepseekDispatch, { foo: "deepseek" }, 'provider "deepseek" returns the DeepSeek response');

globalThis.fetch = originalFetch;
restoreEnv();
console.log("checkProviderSwitch: all assertions passed");
