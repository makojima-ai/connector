// The connector at an address, for people who attach to it without cloning anything.
// It asks for no account, keeps nothing about a visitor and gives everyone the same skills.
import { createMcpHandler } from "@modelcontextprotocol/server";
import { connector } from "./connector.mjs";

const LARGEST = 64 * 1024;
const plain = (status, text, headers) => new Response(`${text}\n`, { status, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff", ...headers } });

export async function web({ files, version }) {
  // Without open streams nobody can hold a place, and an error names nothing from inside.
  const mcp = createMcpHandler(await connector(files, version), { responseMode: "json", maxSubscriptions: 0, onerror: () => {} });
  return async (request) => {
    const { pathname } = new URL(request.url);
    if (pathname === "/") return plain(200, "This is the Makojima connector. Add this address with /mcp at the end to your assistant.\nThe code is at https://github.com/makojima-ai/connector");
    if (pathname !== "/mcp") return plain(404, "There is nothing here. The connector is at /mcp.");
    if (request.method !== "POST") return plain(405, "This address is for an assistant. Add it as a connector.", { allow: "POST" });
    const body = await request.arrayBuffer();
    if (body.byteLength > LARGEST) return plain(413, "That is more than the connector takes.");
    return mcp.fetch(new Request(request.url, { method: "POST", headers: request.headers, body }));
  };
}
