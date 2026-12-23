# Makojima Connector

We made this to be able to give an assistant our skills in one place. A skill is a short file that explains how we want one job done, and the assistant reads it before it starts.

There are four simple ones in here right now, and we are still iterating on them:

| Skill | What it helps with |
| --- | --- |
| `check-before-done` | Checking the work against what was asked before calling it done |
| `duplicate-check` | Finding possible duplicates and showing the evidence, without deleting anything |
| `meeting-follow-up` | Turning notes into a follow-up that keeps decisions and ideas apart |
| `plain-interface` | Building a screen that is plain and easy to use |

It runs on your own computer and only reads the files in this folder. There is no account or key to set up, and it doesn't use the internet once it is installed.

## Have Your Assistant Set It Up

This is the easiest way. Paste this into Claude Code, or another assistant that is able to use your terminal:

```text
Clone https://github.com/makojima-ai/connector. Read README.md, server.mjs and connector.mjs, and tell me what it does before you run anything. When I agree, run "npm ci --ignore-scripts" in it and connect server.mjs to this assistant as an MCP server named makojima. Then list its skills and ask me which one to try.
```

## Set It Up Yourself

You will need Git and Node 22 or later.

```sh
git clone https://github.com/makojima-ai/connector.git
cd connector
npm ci --ignore-scripts
```

Then connect it to Claude Code from the same folder:

```sh
claude mcp add --scope user makojima -- node "$PWD/server.mjs"
```

For another assistant, add a local MCP server with the command `node` and the full path to `server.mjs`.

## Using It

Start a new conversation and ask for something like "use the duplicate check skill on this list". The assistant has two tools for this. `list_skills` shows what is there, and `read_skill` opens one of them. An assistant that already knows how to get skills from a connector will find them by itself.

In Claude Code you can also type `/` and look for `makojima` to pick a skill yourself.

## Attaching To It At An Address

The same connector is able to run at a web address, where people attach to it without cloning anything. We are still building this out and don't have a public one yet. If you want to host your own, `npm run build` puts the skills together and `worker.mjs` runs on Cloudflare Workers. The address for your assistant then ends in `/mcp`.

## How It Is Put Together

| File | What it does |
| --- | --- |
| `connector.mjs` | The connector itself: the skills, the two tools and the prompts |
| `server.mjs` | Runs it on your computer |
| `web.mjs` and `worker.mjs` | Run it at an address |
| `files.mjs` | Reads the `skills` folder |

`npm test` tries both ways with older and newer assistants.

## Adding Your Own

Make a folder in `skills` with a `SKILL.md` that opens the same way as the others, then restart the connector. This is a good way to try it with a job you already do often.

## Removing It

Run `claude mcp remove makojima` and delete the folder.

## Good To Know

This is an early version, and we may clean up its history while we test. If you cloned it and an update doesn't go through, delete the folder and clone it again. If you find a problem with it, [SECURITY.md](SECURITY.md) says where to write.

More about us is on [makojima.ai](https://makojima.ai). The code is under the [MIT License](LICENSE), which doesn't cover the Makojima name or picture.
