// github_read's `lookup`, routed: a name goes to the hosted `ds_get`, a task in
// words to `ds_find`, and any miss of the hosted MCP answers from the facts
// baked into the Worker. The client is a fake, so nothing reaches the network.
import { test } from "node:test";
import assert from "node:assert/strict";

import { classifyDsQuery, lookupDesignSystem, readGithub, type GithubReadDeps } from "../src/tools/github-read";
import { dsFacts } from "../src/integrations/ds-facts";
import { dsMcpClient, type DsMcpClient, type DsMcpResult, type DsSection } from "../src/integrations/ds-mcp";

function fakeClient(answer: DsMcpResult) {
  const calls: Array<{ tool: "find" | "get" | "guide"; arg: string; section?: DsSection }> = [];
  const client: DsMcpClient = {
    find: async (query) => (calls.push({ tool: "find", arg: query }), answer),
    get: async (name, section) => (calls.push({ tool: "get", arg: name, ...(section ? { section } : {}) }), answer),
    guide: async (topic) => (calls.push({ tool: "guide", arg: topic }), answer),
  };
  return { calls, client };
}

const parse = async (p: Promise<string>) => JSON.parse(await p);

test("a named component asks the hosted ds_get and returns its text", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "# Modal\n\nimport { Modal } from '@/components';" });
  const out = await parse(lookupDesignSystem("Modal", { ds: client }));
  assert.deepEqual(calls, [{ tool: "get", arg: "Modal" }]);
  assert.equal(out.ok, true);
  assert.equal(out.lookup, "Modal");
  assert.equal(out.source, "hosted");
  assert.equal(out.tool, "ds_get");
  assert.match(out.text, /# Modal/);
});

test("a name in any case, a prop or a token goes to ds_get under its baked name, with the section", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "x" });
  await lookupDesignSystem("card", { ds: client });
  await lookupDesignSystem("Button.appearance", { ds: client });
  await lookupDesignSystem("--stack-md", { ds: client });
  await lookupDesignSystem("Modal", { ds: client, section: "usage" });
  assert.deepEqual(calls, [
    { tool: "get", arg: "Card" },
    { tool: "get", arg: "Button.appearance" },
    { tool: "get", arg: "--stack-md" },
    { tool: "get", arg: "Modal", section: "usage" },
  ]);
});

test("asking for a component's behavior costs one request, like any other section", async () => {
  const sent: unknown[] = [];
  const ds = dsMcpClient({
    key: "k1",
    post: async (_url, init) => {
      sent.push(JSON.parse(String(init.body)).params);
      return Response.json({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text: "Modal runs on dialog" }] } });
    },
  });
  const out = await parse(readGithub({ lookup: "Modal", section: "behavior" }, { ds } as GithubReadDeps));
  assert.equal(out.source, "hosted");
  assert.deepEqual(sent, [{ name: "ds_get", arguments: { names: ["Modal"], section: "behavior" } }]);
});

test("a task in words asks the hosted ds_find", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "component import { Checkbox } from '@/components';" });
  const out = await parse(lookupDesignSystem("choose many options from a list", { ds: client }));
  assert.deepEqual(calls, [{ tool: "find", arg: "choose many options from a list" }]);
  assert.equal(out.tool, "ds_find");
  assert.match(out.text, /Checkbox/);
});

test("a token role answers from the built-in facts, with no call", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "never" });
  const out = await parse(lookupDesignSystem("stack", { ds: client }));
  assert.deepEqual(calls, []);
  assert.equal(out.source, "built-in");
  assert.ok(out.tokens.length > 0);
});

test("a hosted miss on a name falls back to the built-in answer and says why", async () => {
  const { client } = fakeClient({ ok: false, reason: "timeout", detail: "no answer in 8000 ms" });
  const out = await parse(lookupDesignSystem("card", { ds: client }));
  assert.equal(out.source, "built-in");
  assert.equal(out.fallback, "timeout");
  assert.equal(out.answer.name, "Card");
  assert.equal(out.answer.status, "exists");
  assert.equal(out.answer.import, "import { Card } from '@/components';");
});

test("a prop a component passes on says which component it comes from, and the note says how to read that", async () => {
  const whole = await parse(lookupDesignSystem("AiChat"));
  const props = whole.answer.props as Array<{ name: string; from?: string }>;
  assert.equal(props.find((p) => p.name === "sidebar")?.from, "Frame");
  assert.equal(props.find((p) => p.name === "respond")?.from, undefined);
  const one = await parse(lookupDesignSystem("AiChat.sidebar"));
  assert.equal(one.answer.status, "exists");
  assert.equal(one.answer.from, "Frame");
  assert.match(one.note, /comes from Frame/);
});

test("a hosted miss on a task in words falls back, and says the built-in facts match names only", async () => {
  const { client } = fakeClient({ ok: false, reason: "no-key", detail: "DS_MCP_KEY is not set" });
  const out = await parse(lookupDesignSystem("choose many options from a list", { ds: client }));
  assert.equal(out.source, "built-in");
  assert.equal(out.fallback, "no-key");
  assert.equal(out.answer.status, "unknown");
  assert.match(out.note, /names only/);
  assert.match(out.note, /agent-views\/components\/index\.md/);
});

test("with no client the built-in facts answer, as before", async () => {
  const out = await parse(lookupDesignSystem("card"));
  assert.equal(out.source, "built-in");
  assert.equal(out.fallback, undefined);
  assert.equal(out.answer.status, "exists");
});

test("the query is classified from the built-in facts alone: a token role, a get or a find", () => {
  const facts = dsFacts();
  assert.equal(classifyDsQuery("stack", facts).kind, "token-role");
  assert.deepEqual(classifyDsQuery("Button.appearance=primary", facts), {
    kind: "get",
    q: "Button.appearance=primary",
    found: facts.find("Button.appearance=primary"),
    name: "Button.appearance",
  });
  assert.equal(classifyDsQuery("--stack-md", facts).kind, "get");
  assert.equal(classifyDsQuery("choose many options from a list", facts).kind, "find");
});

test("a section reaches ds_get by name, practices under its old name examples too", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "x" });
  const deps = { ds: client } as unknown as GithubReadDeps;
  await readGithub({ lookup: "Modal", section: "practices" }, deps);
  await readGithub({ lookup: "Modal", section: "examples" }, deps);
  await readGithub({ lookup: "Modal", section: "behavior" }, deps);
  assert.deepEqual(calls, [
    { tool: "get", arg: "Modal", section: "practices" },
    { tool: "get", arg: "Modal", section: "practices" },
    { tool: "get", arg: "Modal", section: "behavior" },
  ]);
});

test("ui-sdk, or one of its files, asks the hosted ds_guide", async () => {
  const { calls, client } = fakeClient({ ok: true, text: "both" });
  const out = await parse(lookupDesignSystem("ui-sdk", { ds: client }));
  await lookupDesignSystem("UI-SDK testing", { ds: client });
  assert.deepEqual(calls, [{ tool: "guide", arg: "ui-sdk" }, { tool: "guide", arg: "ui-sdk testing" }]);
  assert.deepEqual([out.source, out.tool, out.text], ["hosted", "ds_guide", "both"]);
});

test("a word after ui-sdk that is no file of its skill is a search, as any other", async () => {
  const calls: string[] = [];
  const client: DsMcpClient = {
    find: async (query) => (calls.push(`find ${query}`), { ok: true, text: "DropdownMenu" }),
    get: async () => ({ ok: false, reason: "error", detail: "" }),
    guide: async (topic) => (calls.push(`guide ${topic}`), { ok: false, reason: "no-file", detail: "" }),
  };
  const out = await parse(lookupDesignSystem("ui-sdk menu", { ds: client }));
  assert.deepEqual(calls, ["guide ui-sdk menu", "find ui-sdk menu"]);
  assert.equal(out.text, "DropdownMenu");
});

test("when the hosted guide misses, PLUS's rules come from the bundle, with their version and where ui-sdk's own skill is", async () => {
  const { client } = fakeClient({ ok: false, reason: "no-key", detail: "" });
  const out = await parse(lookupDesignSystem("ui-sdk", { ds: client }));
  assert.equal(out.source, "built-in");
  assert.equal(out.fallback, "no-key");
  assert.match(out.text, /## What PLUS does differently/);
  assert.match(out.text, /# What a person needs to do → the PLUS component/);
  assert.match(out.version, /^\d+\.\d+\.\d+/);
  assert.equal(out.skill, `https://unpkg.com/@ui-sdk/core@${out.version}/skills/ui-sdk/SKILL.md`);
  assert.ok(out.text.includes(`Reviewed against ui-sdk \`${out.version}\``));
  assert.match(out.note, /cut at 8,000 characters/);
  assert.match(out.note, /What imports can't say/, "the section its rules point to, which the bundle leaves out");
});
