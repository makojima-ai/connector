// What the connector is, for both ways in: server.mjs runs it on your computer, worker.mjs serves it at an address.
// It gives an assistant the skills it was started with. It opens nothing else and changes nothing.
import { McpServer } from "@modelcontextprotocol/server";
import { memorySkillFiles, SkillsExtension } from "@modelcontextprotocol/server/ext/skills";
import * as z from "zod/v4";

const readOnly = { readOnlyHint: true, openWorldHint: false };
const say = (text) => ({ content: [{ type: "text", text }] });

/** `files` holds every skill file by its path, such as "duplicate-check/SKILL.md". A skill with a mistake in it stops the start. */
export async function connector(files, version) {
  // The standard way: an assistant that knows skills finds them by itself.
  const catalog = await SkillsExtension.load(memorySkillFiles(files), { strict: true });
  const skills = new Map(catalog.entries.map(({ frontmatter: { name, description } }) => {
    const text = files[`${name}/SKILL.md`];
    return [name, { name, description, text, title: text.match(/^# (.+)$/m)?.[1] ?? name }];
  }));

  return () => {
    const server = new McpServer({ name: "makojima", version }, { extensions: [catalog] });
    // Many assistants don't know skills yet. For them there are two tools, and a prompt for each skill.
    server.registerTool("list_skills", {
      title: "List Skills", annotations: readOnly, inputSchema: z.object({}),
      description: "List the Makojima skills with what each one is for. Use it first, to see whether a skill fits the task.",
    }, async () => say([...skills.values()].map((skill) => `${skill.name}: ${skill.description}`).join("\n")));

    server.registerTool("read_skill", {
      title: "Read A Skill", annotations: readOnly, inputSchema: z.object({ name: z.string().max(64).describe("The name from list_skills") }),
      description: "Read one Makojima skill in full. Follow its steps for the task the person gave you.",
    }, async ({ name }) => {
      const skill = skills.get(name);
      return skill ? say(skill.text) : { ...say(`There is no skill with that name. The names are: ${[...skills.keys()].join(", ")}.`), isError: true };
    });

    for (const skill of skills.values()) server.registerPrompt(skill.name, { title: skill.title, description: skill.description },
      async () => ({ messages: [{ role: "user", content: { type: "text", text: `Use this skill for my next task.\n\n${skill.text}` } }] }));
    return server;
  };
}
