import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { connector } from "../connector.mjs";
import { files, version } from "../files.mjs";
import { web } from "../web.mjs";

const names = readdirSync(new URL("../skills/", import.meta.url)).sort();
const at = "https://connector.test";
const answer = await web({ files, version });
const ways = {
  // Started from another folder, because an assistant does that too.
  "on your computer": () => new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL("../server.mjs", import.meta.url))], cwd: "/" }),
  "at an address": () => new StreamableHTTPClientTransport(new URL("/mcp", at), { fetch: (url, init) => answer(new Request(url, init)) }),
};
const ages = { "an older assistant": undefined, "a new assistant": { versionNegotiation: { mode: { pin: "2026-07-28" } } } };
async function connected(way, options, work) {
  const client = new Client({ name: "test", version: "1.0.0" }, options);
  try { await client.connect(ways[way]()); await work(client); } finally { await client.close(); }
}
const words = (result) => result.content[0].text;

for (const way of Object.keys(ways)) for (const [age, options] of Object.entries(ages)) {
  test(`${way}, ${age} finds every skill and reads one in full`, () => connected(way, options, async (client) => {
    const listed = words(await client.callTool({ name: "list_skills", arguments: {} }));
    for (const name of names) assert.match(listed, new RegExp(`^${name}: .{40,}$`, "m"));
    assert.equal(words(await client.callTool({ name: "read_skill", arguments: { name: "duplicate-check" } })), files["duplicate-check/SKILL.md"]);
  }));
  test(`${way}, ${age} that knows skills reads them the standard way`, () => connected(way, options, async (client) => {
    assert.ok(client.getServerCapabilities()?.extensions?.["io.modelcontextprotocol/skills"]);
    const { contents } = await client.readResource({ uri: "skill://duplicate-check/SKILL.md" });
    assert.equal(contents[0].text, files["duplicate-check/SKILL.md"]);
  }));
}
test("a person can pick each skill by name", () => connected("on your computer", undefined, async (client) => {
  assert.deepEqual((await client.listPrompts()).prompts.map((prompt) => prompt.name).sort(), names);
  assert.match((await client.getPrompt({ name: "plain-interface" })).messages[0].content.text, /# Plain Interface/);
}));
test("it opens nothing outside the skills, and says which names there are", () => connected("at an address", undefined, async (client) => {
  for (const name of ["../package.json", "/etc/passwd", "duplicate-check/../../server.mjs", "__proto__", ""]) {
    const result = await client.callTool({ name: "read_skill", arguments: { name } });
    assert.equal(result.isError, true, name); assert.match(words(result), /The names are: .*duplicate-check/);
  }
  for (const uri of ["skill://duplicate-check/../../package.json", "file:///etc/passwd", "skill://nothing/SKILL.md"]) await assert.rejects(client.readResource({ uri }), uri);
}));
test("every tool only reads", () => connected("on your computer", undefined, async (client) => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), ["list_skills", "read_skill"]);
  for (const tool of tools) assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
}));
test("a skill with a mistake in it stops the start", async () => {
  await assert.rejects(connector({ "good-name/SKILL.md": "---\nname: other-name\ndescription: The folder has another name.\n---\n" }, version));
});
test("the address explains itself to a person, and refuses what is not for it", async () => {
  const ask = (path, init) => answer(new Request(at + path, init));
  const front = await ask("/");
  assert.equal(front.status, 200); assert.match(await front.text(), /github\.com\/makojima-ai\/connector/);
  assert.equal((await ask("/skills.json")).status, 404);
  assert.equal((await ask("/mcp")).status, 405);
  assert.equal((await ask("/mcp", { method: "POST", body: "x".repeat(70_000) })).status, 413);
  const broken = await ask("/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "{" });
  assert.equal(broken.status, 400); assert.doesNotMatch(await broken.text(), /\.mjs|node_modules/);
});
